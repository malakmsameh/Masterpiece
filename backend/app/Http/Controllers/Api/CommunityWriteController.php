<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Recipe;
use App\Support\RecipeLocale;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

final class CommunityWriteController extends Controller
{
    public function createPost(Request $request)
    {
        $locale=RecipeLocale::fromRequest($request);
        $data=$request->validate([
            'recipe_id'=>['required','integer','min:1','exists:recipes,id'],
            'kind'=>['required','in:question,tip,experience'],
            'title'=>['required','string','min:4','max:120'],
            'body'=>['required','string','min:8','max:2000'],
        ]);
        $recipe=Recipe::findOrFail($data['recipe_id']);
        $this->assertPublicRecipe($recipe,$locale);
        $ar=$locale==='ar';
        $id=DB::table('community_posts')->insertGetId([
            'user_id'=>$request->user()->id,'recipe_id'=>$recipe->id,'kind'=>$data['kind'],
            'title'=>$ar?'':$data['title'],'title_ar'=>$ar?$data['title']:'',
            'body'=>$ar?'':$data['body'],'body_ar'=>$ar?$data['body']:'',
            'is_demo'=>false,'created_at'=>now(),'updated_at'=>now(),
        ]);
        return response()->json(['id'=>$id],201);
    }

    public function createReply(Request $request, int $post, CommunityReadController $reader)
    {
        $locale=RecipeLocale::fromRequest($request);
        $data=$request->validate(['body'=>['required','string','min:2','max:1200']]);
        $id=DB::transaction(function () use ($request,$post,$reader,$locale,$data) {
            DB::table('community_posts')->where('id',$post)->lockForUpdate()->first();
            $reader->visiblePost($post,$locale);
            return DB::table('community_replies')->insertGetId([
                'community_post_id'=>$post,'user_id'=>$request->user()->id,'body'=>$data['body'],
                'created_at'=>now(),'updated_at'=>now(),
            ]);
        });
        return response()->json(['id'=>$id],201);
    }

    public function deletePost(Request $request, int $post)
    {
        $count=DB::table('community_posts')->where('id',$post)->where('user_id',$request->user()->id)
            ->where('is_demo',false)->whereNull('deleted_at')->update(['deleted_at'=>now(),'updated_at'=>now()]);
        abort_unless($count,404);
        return response()->noContent();
    }

    public function deleteReply(Request $request, int $post, int $reply)
    {
        $count=DB::table('community_replies')->where('id',$reply)->where('community_post_id',$post)
            ->where('user_id',$request->user()->id)->whereNull('deleted_at')->update(['deleted_at'=>now(),'updated_at'=>now()]);
        abort_unless($count,404);
        return response()->noContent();
    }

    public function myReview(Request $request, Recipe $recipe)
    {
        $locale=RecipeLocale::fromRequest($request);
        $this->assertPublicRecipe($recipe,$locale);
        $row=$recipe->ratings()->where('user_id',$request->user()->id)->where('is_demo',false)->first();
        return response()->json(['review'=>$row?[
            'rating'=>$row->rating,'text'=>$locale==='ar'?$row->review_ar:$row->review,
        ]:null])->header('Cache-Control','private, no-store');
    }

    public function saveReview(Request $request, Recipe $recipe)
    {
        $locale=RecipeLocale::fromRequest($request);
        $data=$request->validate([
            'tried'=>['required','accepted'],'rating'=>['required','integer','between:1,5'],
            'review'=>['nullable','string','max:1200'],
        ]);
        $this->assertPublicRecipe($recipe,$locale);
        $column=$locale==='ar'?'review_ar':'review';
        DB::table('recipe_ratings')->upsert([[
            'user_id'=>$request->user()->id,'recipe_id'=>$recipe->id,'rating'=>$data['rating'],
            $column=>$data['review'] ?? null,'is_demo'=>false,'created_at'=>now(),'updated_at'=>now(),
        ]],['user_id','recipe_id'],['rating',$column,'updated_at']);
        return response()->json(['rating'=>(int)$data['rating']]);
    }

    public function deleteReview(Request $request, Recipe $recipe)
    {
        $recipe->ratings()->where('user_id',$request->user()->id)->where('is_demo',false)->delete();
        return response()->noContent();
    }

    private function assertPublicRecipe(Recipe $recipe,string $locale): void
    {
        abort_unless($recipe->status==='published' && $recipe->approvedTranslation($locale),404);
    }
}
