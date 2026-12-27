<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreCategoryRequest;
use App\Http\Requests\Admin\UpdateCategoryRequest;
use App\Models\Category;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use App\Support\RecipeLocale;

class CategoryController extends Controller
{
    /**
     * GET /api/admin/categories
     * Optional query: ?search=...&page=2
     */
    public function index(Request $request): JsonResponse
    {
        $locale = RecipeLocale::fromRequest($request); $nameField = $locale === 'ar' ? 'name_ar' : 'name';
        $request->validate([
            'search'   => 'nullable|string|max:255',
        ]);

        $query = Category::withCount('recipes');

        if ($request->search) {
            $query->where(function ($q) use ($request, $nameField) {
                $q->where($nameField, 'like', '%' . $request->search . '%');
            });
        }

        $categories = $query->orderByDesc('id')->paginate(10);

        return response()->json($categories);
    }

    /**
     * POST /api/admin/categories
     */
    public function store(StoreCategoryRequest $request): JsonResponse
    {
        $data=$request->validated();$locale=$data['locale'];unset($data['locale']);
        foreach(['name','description'] as $field){$data[$locale==='ar'?$field.'_ar':$field]=$data[$field];$data[$locale==='ar'?$field:$field.'_ar']='';}
        $category = Category::create($data);

        return response()->json([
            'message'  => 'Category created successfully',
            'category' => $category,
        ], 201);
    }

    /**
     * GET /api/admin/categories/{category}
     */
    public function show(Request $request, Category $category): JsonResponse
    {
        $category->loadCount('recipes');

        return response()->json(['category' => $category]);
    }

    /**
     * PUT /api/admin/categories/{category}
     */
    public function update(UpdateCategoryRequest $request, Category $category): JsonResponse
    {
        $data=$request->validated();$locale=$data['locale'];unset($data['locale']);
        foreach(['name','description'] as $field){if(array_key_exists($field,$data)&&$locale==='ar'){$data[$field.'_ar']=$data[$field];unset($data[$field]);}}
        $category->update($data);

        return response()->json([
            'message'  => 'Category updated successfully',
            'category' => $category->fresh(),
        ]);
    }

    /**
     * DELETE /api/admin/categories/{category}
     */
    public function destroy(Category $category): JsonResponse
    {
        if ($category->recipes()->exists()) {
            return response()->json([
                'message' => 'Cannot delete this category because it has recipes.',
            ], 409);
        }

        $category->delete();

        return response()->json(['message' => 'Category deleted successfully']);
    }
}
