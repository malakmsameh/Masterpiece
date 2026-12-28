<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreTagRequest;
use App\Http\Requests\Admin\UpdateTagRequest;
use App\Models\Tag;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use App\Support\RecipeLocale;

class TagController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $locale = RecipeLocale::fromRequest($request);
        $nameField = $locale === 'ar' ? 'name_ar' : 'name';
        $filters = $request->validate(['search' => ['nullable', 'string', 'max:255'], 'is_active' => ['nullable', 'boolean'], 'hide_import_marker' => ['nullable', 'boolean']]);
        $query = Tag::query()->withCount('recipes');
        if ($request->boolean('hide_import_marker')) {
            $query->where('slug', '<>', 'dataset-import');
        }
        if (! empty($filters['search'])) {
            $search = $filters['search'];
            $query->where(fn ($q) => $q->where($nameField, 'like', "%{$search}%")
                ->orWhere('slug', 'like', "%{$search}%"));
        }
        if (array_key_exists('is_active', $filters) && $filters['is_active'] !== null) {
            $query->where('is_active', $filters['is_active']);
        }

        $page = $query->orderByDesc('id')->paginate(10)->withQueryString();
        $page->getCollection()->transform(fn (Tag $tag) => ['id'=>$tag->id,'name'=>$tag->{$nameField},'locale'=>$locale,'slug'=>$tag->slug,'color'=>$tag->color,'is_active'=>$tag->is_active,'recipes_count'=>$tag->recipes_count]);
        return response()->json($page);
    }

    public function store(StoreTagRequest $request): JsonResponse
    {
        $data = $request->validated(); $locale = $data['locale']; unset($data['locale']);
        $data[$locale === 'ar' ? 'name_ar' : 'name'] = $data['name']; $data[$locale === 'ar' ? 'name' : 'name_ar'] = '';
        return response()->json(['message' => $locale === 'ar' ? 'تم إنشاء الوسم.' : 'Tag created successfully.', 'tag' => Tag::create($data)], 201);
    }

    public function show(Request $request, Tag $tag): JsonResponse
    {
        $locale = RecipeLocale::fromRequest($request); $tag->loadCount('recipes');
        return response()->json(['tag'=>['id'=>$tag->id,'name'=>$tag->{$locale === 'ar' ? 'name_ar' : 'name'},'locale'=>$locale,'slug'=>$tag->slug,'color'=>$tag->color,'is_active'=>$tag->is_active,'recipes_count'=>$tag->recipes_count]]);
    }

    public function update(UpdateTagRequest $request, Tag $tag): JsonResponse
    {
        $data = $request->validated(); $locale = $data['locale']; unset($data['locale']);
        if ($locale === 'ar' && array_key_exists('name', $data)) {
            $data['name_ar'] = $data['name'];
            unset($data['name']);
        }
        $tag->update($data);

        $tag = $tag->fresh();
        return response()->json(['message' => $locale === 'ar' ? 'تم تحديث الوسم.' : 'Tag updated successfully.', 'tag'=>['id'=>$tag->id,'name'=>$tag->{$locale === 'ar' ? 'name_ar' : 'name'},'locale'=>$locale,'slug'=>$tag->slug,'color'=>$tag->color,'is_active'=>$tag->is_active]]);
    }

    public function destroy(Tag $tag): JsonResponse
    {
        if ($tag->recipes()->exists()) {
            return response()->json(['message' => 'Cannot delete a tag that is assigned to recipes.'], 409);
        }

        $tag->delete();

        return response()->json(['message' => 'Tag deleted successfully.']);
    }
}
