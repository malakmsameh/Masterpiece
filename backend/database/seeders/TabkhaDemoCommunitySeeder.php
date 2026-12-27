<?php

namespace Database\Seeders;

use App\Models\User;
use App\Support\TabkhaDemo;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use LogicException;

final class TabkhaDemoCommunitySeeder extends Seeder
{
    private const RECIPES = [
        ['Qalayet Bandora', 'قلاية بندورة مع خبز!', 'Tomato skillet and flatbread!',
            'خلّيتها تتسبك شوي زيادة، وقدمتها مع خبز الشراك والزيتون.', 'I simmered it a little longer and served it with shrak and olives.',
            'خفّفت الفلفل وصارت مناسبة لسفرة البيت.', 'I used less pepper for the family table.'],
        ['Freekeh with Chicken', 'غدا الفريكة', 'Freekeh for lunch',
            'حضّرت الفريكة من بكير وقدّمت جنبها لبن وسلطة خيار.', 'I cooked the freekeh ahead and served it with yogurt and cucumber salad.',
            'طلعت طيبة. المرة الجاي بحمّر الدجاج شوي أكثر.', 'It tasted great. Next time I’d brown the chicken a little more.'],
        ['Hummus with Tahini', 'حمص على طريقتنا', 'Hummus our way',
            'حطّيت كم حبّة حمص كاملة على الوجه مع سماق وزيت زيتون.', 'I topped it with whole chickpeas, sumac, and olive oil.',
            'بحب قوامه أنعم، فزدت شوي مي وأنا بخلط.', 'I like it smoother, so I added a splash of water while blending.'],
        ['Parsley and Bulgur Tabbouleh', 'تبولة لسفرة الجمعة', 'Tabbouleh for Friday',
            'قطّعت البقدونس من قبل، وضفت الليمون وقت التقديم.', 'I chopped the parsley ahead and added the lemon just before serving.',
            'البرغل كان مضبوط، وحطّيت نعنع زيادة لأني بحبه.', 'The bulgur came out well; I added extra mint because I like it.'],
        ['Whole-Wheat Skillet Flatbreads', 'خبز سخن عالمقلاة', 'Warm skillet flatbread',
            'أول رغيف طلع سميك شوي. رقّقت الباقي وقدّمته مع الحمص.', 'The first loaf was a little thick. I rolled the rest thinner and served them with hummus.',
            'زبط معي أحسن لما تركت العجينة ترتاح قبل الفرد.', 'It worked better for me after resting the dough before rolling.'],
        ['Grilled Zucchini with Dill Yogurt', 'كوسا ولبن بالشبت', 'Zucchini and dill yogurt',
            'حمّرت الكوسا وقدّمت اللبن عجنب عشان كل واحد يحط اللي بناسبه.', 'I browned the zucchini and served the yogurt on the side.',
            'حطّيت شبت أكثر. الوصفة بتليق جنب الرز.', 'I added more dill. It goes nicely with rice.'],
        ['Chicken and Broccoli Rice Pot', null, null,
            'فكرة مرتّبة للدوام، أخدت منه حصة للغدا.', 'It worked well to pack for lunch.',
            'الخضرة زبطت، بس بحب الرز أطرى شوي.', 'The vegetables were good; I’d like the rice a little softer.'],
        ['Tomato and Pepper Shakshuka', null, null,
            'عملتها عالفطور وقدّمت خبز محمّص جنبها.', 'I made it for breakfast with toasted bread.',
            'خفّفت الحار، وزدت الفلفل الحلو.', 'I used less heat and a little more sweet pepper.'],
        ['Shrak Fattet Hummus', null, null,
            'خلّيت الخبز للآخر عشان يضل مقرمش.', 'I added the bread last to keep it crisp.',
            'اللبن والحمص طلعوا زاكيين، بس بفضّل ثوم أقل.', 'The yogurt and chickpeas were tasty, but I prefer less garlic.'],
        ['Garlic Fava Bean Salad', null, null,
            'حطّيت الليمون عند التقديم وقدّمت معها خبز.', 'I added the lemon before serving and had it with bread.',
            'سريعة ولطيفة. بزبط أخلّي الثوم أخف.', 'Quick and nice; I’d use less garlic next time.'],
    ];

    public function run(): void
    {
        if (!TabkhaDemo::enabled()) {
            throw new LogicException('This seeder is restricted to a tabkha_demo_* database.');
        }
        DB::transaction(function (): void {
            $authors = collect(['أم يزن','دانا','زينة','عمر'])->map(function (string $name, int $i): int {
                $email = 'community-sample-'.($i+1).'@tabkha-demo.test';
                $user = User::query()->where('email',$email)->first();
                if ($user && ($user->name !== $name || $user->status !== 'inactive')) {
                    throw new LogicException('Sample account identity conflict.');
                }
                return ($user ?? User::query()->create([
                    'name'=>$name, 'email'=>$email, 'status'=>'inactive', 'password'=>Str::random(64),
                ]))->id;
            });
            foreach (self::RECIPES as $i => [$title,$titleAr,$postTitle,$reviewAr,$review,$otherAr,$other]) {
                $recipe = DB::table('recipes as r')->join('recipe_translations as t','t.recipe_id','=','r.id')
                    ->where('r.status','published')->where('t.status','approved')->where('t.locale','en')
                    ->where('t.title',$title)->orderBy('r.id')->value('r.id');
                if (!$recipe) continue;
                $date = now()->subDays($i)->subHours($i+1);
                if ($titleAr && $postTitle) {
                    $key='tabkha-community-v1-'.($i+1);
                    $existing=DB::table('community_posts')->where('seed_key',$key)->first();
                    if ($existing && !$existing->is_demo) throw new LogicException('Sample post identity conflict.');
                    DB::table('community_posts')->insertOrIgnore([
                        'seed_key'=>$key,'user_id'=>$authors[$i%4],'recipe_id'=>$recipe,'title'=>$postTitle,'title_ar'=>$titleAr,
                        'body'=>$review,'body_ar'=>$reviewAr,'is_demo'=>true,'created_at'=>$date,'updated_at'=>$date,
                    ]);
                }
                foreach ([[$reviewAr,$review,$i%3===1?4:5],[$otherAr,$other,$i%4===3?3:4]] as $j=>[$ar,$en,$score]) {
                    DB::table('recipe_ratings')->insertOrIgnore([
                        'user_id'=>$authors[($i+$j)%4],'recipe_id'=>$recipe,'rating'=>$score,
                        'review_ar'=>$ar,'review'=>$en,'is_demo'=>true,
                        'created_at'=>$date->copy()->subHours($j),'updated_at'=>$date->copy()->subHours($j),
                    ]);
                }
            }
        });
    }
}
