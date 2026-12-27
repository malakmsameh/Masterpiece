<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Recipe;
use App\Support\RecipeLocale;
use App\Support\TabkhaDemo;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

final class CommunityReadController extends Controller
{
    public function index(Request $request)
    {
        $locale = RecipeLocale::fromRequest($request);
        $input = $request->validate([
            'kind'=>['sometimes','nullable','in:question,tip,experience'],
            'page'=>['sometimes','integer','min:1','max:10000'],
        ]);
        $viewer = $request->user('sanctum')?->id;
        $arabic = $locale === 'ar';
        $title = $arabic ? "COALESCE(NULLIF(p.title_ar,''),p.title)" : "COALESCE(NULLIF(p.title,''),p.title_ar)";
        $body = $arabic ? "COALESCE(NULLIF(p.body_ar,''),p.body)" : "COALESCE(NULLIF(p.body,''),p.body_ar)";
        $posts = DB::table('community_posts as p')
            ->join('users as u','u.id','=','p.user_id')
            ->join('recipes as r','r.id','=','p.recipe_id')
            ->join('recipe_translations as t','t.recipe_id','=','r.id')
            ->where('r.status','published')->where('t.locale',$locale)->where('t.status','approved')
            ->whereNull('p.deleted_at')
            ->when(!TabkhaDemo::enabled(),fn ($q)=>$q->where('p.is_demo',false))
            ->when($input['kind'] ?? null,fn ($q,$kind)=>$q->where('p.kind',$kind))
            ->select(['p.id','u.name as author','p.created_at','r.id as recipe_id','r.image','p.is_demo',
                'p.kind','t.title as recipe_title'])
            ->selectRaw("$title as title, $body as body, CASE WHEN p.user_id = ? AND p.is_demo = 0 THEN 1 ELSE 0 END as own",[$viewer ?? 0])
            ->selectSub(DB::table('community_replies')->whereColumn('community_post_id','p.id')
                ->whereNull('deleted_at')->selectRaw('COUNT(*)'),'reply_count')
            ->orderByDesc('p.id')->simplePaginate(12);
        return response()->json([
            'posts'=>$posts->items(), 'next_page'=>$posts->hasMorePages()?$posts->currentPage()+1:null,
        ])->header('Cache-Control','private, no-store');
    }

    public function replies(Request $request, int $post)
    {
        $locale = RecipeLocale::fromRequest($request);
        $request->validate(['page'=>['sometimes','integer','min:1','max:10000']]);
        $this->visiblePost($post,$locale);
        $viewer = $request->user('sanctum')?->id;
        $rows=DB::table('community_replies as c')->join('users as u','u.id','=','c.user_id')
            ->where('c.community_post_id',$post)->whereNull('c.deleted_at')
            ->select(['c.id','c.body','c.created_at','u.name as author'])
            ->selectRaw('CASE WHEN c.user_id = ? THEN 1 ELSE 0 END as own',[$viewer ?? 0])
            ->orderByDesc('c.id')->simplePaginate(20);
        return response()->json([
            'replies'=>$rows->items(), 'next_page'=>$rows->hasMorePages()?$rows->currentPage()+1:null,
        ])->header('Cache-Control','private, no-store');
    }

    public function visiblePost(int $post, string $locale): void
    {
        $exists=DB::table('community_posts as p')->join('recipes as r','r.id','=','p.recipe_id')
            ->join('recipe_translations as t','t.recipe_id','=','r.id')
            ->where('p.id',$post)->whereNull('p.deleted_at')->where('r.status','published')
            ->where('t.locale',$locale)->where('t.status','approved')
            ->when(!TabkhaDemo::enabled(),fn($q)=>$q->where('p.is_demo',false))->exists();
        abort_unless($exists,404);
    }

    public function reviews(Request $request, Recipe $recipe)
    {
        abort_unless($recipe->status === 'published',404);
        $locale = RecipeLocale::fromRequest($request);
        abort_unless($recipe->approvedTranslation($locale),404);
        $reviews = $recipe->ratings()->whereBetween('rating',[1,5]);
        if (!TabkhaDemo::enabled()) $reviews->where('is_demo',false);
        $summary = (clone $reviews)->selectRaw('COUNT(*) as count, AVG(rating) as average, SUM(CASE WHEN is_demo = 1 THEN 1 ELSE 0 END) as demo_count')->first();
        $content = $reviews->with('user:id,name')->latest('id')->limit(15)->get()
            ->map(fn ($review) => [
                'rating'=>$review->rating,'author'=>$review->user?->name,'created_at'=>$review->created_at,
                'text'=>$locale === 'ar' ? ($review->review_ar ?: $review->review) : ($review->review ?: $review->review_ar),
                'is_demo'=>(bool) $review->is_demo,
            ]);
        return response()->json([
            'count'=>(int) $summary->count,
            'demo_count'=>(int) $summary->demo_count,
            'average'=>$summary->average === null ? null : round((float) $summary->average,1),
            'reviews'=>$content,
        ]);
    }
}
