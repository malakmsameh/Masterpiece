<?php
namespace Tests\Feature;

use App\Models\Ingredient;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class FoodPhotoTest extends TestCase
{
    use RefreshDatabase;

    private function plus(User $user): void
    {
        $id = DB::table('subscription_plans')->insertGetId([
            'name'=>'Photo Test Plus','price'=>0,'currency'=>'JOD','billing_cycle'=>'month','is_active'=>true,
        ]);
        DB::table('plan_features')->insert(['subscription_plan_id'=>$id,
            'feature_id'=>DB::table('features')->where('slug','weekly-ai-meal-planner')->value('id'),'usage_limit'=>5]);
        $user->subscriptions()->create(['subscription_plan_id'=>$id,'status'=>'active','start_date'=>now()->subDay(),'end_date'=>now()->addDay()]);
    }

    private function image(): string
    {
        $image = imagecreatetruecolor(80, 80);
        ob_start();
        imagejpeg($image);
        return 'data:image/jpeg;base64,'.base64_encode(ob_get_clean());
    }

    public function test_scan_requires_plus_and_consent_and_never_saves_a_meal(): void
    {
        config(['services.groq.api_key'=>'test-key','services.groq.vision_model'=>'vision-test','ai.photo_daily_limit'=>1]);
        $user = User::factory()->create();
        $ingredient = Ingredient::factory()->create(['name'=>'Tomato','name_ar'=>'بندورة','default_unit'=>'g','calories_per_100g'=>20,
            'protein_per_100g'=>1,'carbohydrates_per_100g'=>4,'fat_per_100g'=>0]);
        Http::fake(['api.groq.com/*'=>Http::response(['choices'=>[['message'=>['content'=>json_encode(['items'=>[
            ['name'=>'Tomato','ingredient_id'=>$ingredient->id,'grams'=>150],
            ['name'=>'Unknown sauce','ingredient_id'=>99999,'grams'=>-10],
        ]])]]]],200)]);
        $url='/api/user/food-scans?locale=en';
        $body=['image'=>$this->image(),'consent'=>true];
        $this->postJson($url,$body)->assertUnauthorized();
        $this->actingAs($user,'sanctum')->getJson($url)->assertOk()->assertJsonPath('tier','free');
        $this->postJson($url,$body)->assertForbidden();
        $this->plus($user);
        $this->postJson($url,array_replace($body,['consent'=>false]))->assertUnprocessable();
        $this->postJson($url,array_replace($body,['image'=>'data:image/jpeg;base64,AAAA']))->assertUnprocessable();
        Http::assertNothingSent();
        $this->postJson($url,$body)->assertOk()->assertJsonPath('items.0.ingredient_id',$ingredient->id)
            ->assertJsonPath('items.0.grams',150)->assertJsonPath('items.1.ingredient_id',null)
            ->assertJsonPath('items.1.grams',null)->assertJsonPath('remaining',0)->assertJsonPath('approximate',true);
        Http::assertSent(fn ($request) => $request['model']==='vision-test' &&
            str_starts_with($request['messages'][1]['content'][1]['image_url']['url'],'data:image/jpeg;base64,')
            && !str_contains($request['messages'][1]['content'][0]['text'],$user->email));
        $this->assertDatabaseCount('daily_food_logs',0);
        $this->postJson($url,$body)->assertTooManyRequests();
        $this->assertDatabaseHas('ai_generation_usages',['user_id'=>$user->id,'mode'=>'food_photo','status'=>'success']);
        $this->getJson('/api/user/food-scans')->assertJsonPath('remaining',0);
        $items=[['ingredient_id'=>$ingredient->id,'grams'=>200]];
        $this->postJson('/api/user/food-logs/preview',['items'=>$items])->assertOk()->assertJsonPath('nutrition.calories',40);
        $this->assertDatabaseCount('daily_food_logs',0);
        $this->postJson('/api/user/food-logs',['items'=>$items,'servings'=>1,'consumed_at'=>now()->toDateTimeString(),'calories'=>999])
            ->assertCreated()->assertJsonPath('log.calories',40);
    }

    public function test_bad_provider_result_releases_only_photo_allowance(): void
    {
        config(['services.groq.api_key'=>'test-key','services.groq.vision_model'=>'vision-test','ai.photo_daily_limit'=>1]);
        $user=User::factory()->create();
        $this->plus($user);
        Ingredient::factory()->create(['name'=>'Oats','name_ar'=>'شوفان','default_unit'=>'g','calories_per_100g'=>100,'protein_per_100g'=>5,'carbohydrates_per_100g'=>15,'fat_per_100g'=>2]);
        $this->actingAs($user,'sanctum');
        Http::fake(['api.groq.com/*'=>Http::response(['error'=>'unavailable'],503)]);
        $this->postJson('/api/user/food-scans',['image'=>$this->image(),'consent'=>true])->assertStatus(502);
        $this->getJson('/api/user/food-scans')->assertJsonPath('remaining',1);
        $this->assertDatabaseHas('ai_generation_usages',['user_id'=>$user->id,'mode'=>'food_photo','status'=>'failure']);
        $this->assertDatabaseCount('daily_food_logs',0);
    }
}
