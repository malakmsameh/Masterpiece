<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreAllergyRequest;
use App\Http\Requests\Admin\UpdateAllergyRequest;
use App\Models\Allergy;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use App\Support\RecipeLocale;

class AllergyController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $locale = RecipeLocale::fromRequest($request);
        $nameField = $locale === 'ar' ? 'name_ar' : 'name';
        $descriptionField = $locale === 'ar' ? 'description_ar' : 'description';
        $filters = $request->validate(['search' => ['nullable', 'string', 'max:255'], 'is_active' => ['nullable', 'boolean']]);
        $query = Allergy::query()->withCount('users');
        if (! empty($filters['search'])) {
            $search = $filters['search'];
            $query->where(fn ($q) => $q->where($nameField, 'like', "%{$search}%")
                ->orWhere('slug', 'like', "%{$search}%"));
        }
        if (array_key_exists('is_active', $filters) && $filters['is_active'] !== null) {
            $query->where('is_active', $filters['is_active']);
        }

        $page = $query->orderByDesc('id')->paginate(10)->withQueryString();
        $page->getCollection()->transform(fn (Allergy $allergy) => ['id'=>$allergy->id,'name'=>$allergy->{$nameField},'description'=>$allergy->{$descriptionField},'locale'=>$locale,'slug'=>$allergy->slug,'icon'=>$allergy->icon,'is_active'=>$allergy->is_active,'users_count'=>$allergy->users_count]);
        return response()->json($page);
    }

    public function store(StoreAllergyRequest $request): JsonResponse
    {
        $data = $request->validated(); $locale = $data['locale']; unset($data['locale']);
        $data[$locale === 'ar' ? 'name_ar' : 'name'] = $data['name']; $data[$locale === 'ar' ? 'name' : 'name_ar'] = '';
        if (array_key_exists('description',$data)) { $data[$locale === 'ar' ? 'description_ar' : 'description'] = $data['description']; if ($locale === 'ar') unset($data['description']); }
        return response()->json(['message' => $locale === 'ar' ? 'تم إنشاء سجل الحساسية.' : 'Allergy created successfully.', 'allergy' => Allergy::create($data)], 201);
    }

    public function show(Request $request, Allergy $allergy): JsonResponse
    {
        $locale = RecipeLocale::fromRequest($request); $allergy->loadCount('users');
        return response()->json(['allergy'=>['id'=>$allergy->id,'name'=>$allergy->{$locale === 'ar' ? 'name_ar' : 'name'},'description'=>$allergy->{$locale === 'ar' ? 'description_ar' : 'description'},'locale'=>$locale,'slug'=>$allergy->slug,'icon'=>$allergy->icon,'is_active'=>$allergy->is_active,'users_count'=>$allergy->users_count]]);
    }

    public function update(UpdateAllergyRequest $request, Allergy $allergy): JsonResponse
    {
        $data = $request->validated(); $locale = $data['locale']; unset($data['locale']);
        if ($locale === 'ar' && array_key_exists('name', $data)) {
            $data['name_ar'] = $data['name'];
            unset($data['name']);
        }
        if (array_key_exists('description',$data)) { if ($locale === 'ar') { $data['description_ar'] = $data['description']; unset($data['description']); } }
        $allergy->update($data);

        $allergy = $allergy->fresh();
        return response()->json(['message' => $locale === 'ar' ? 'تم تحديث سجل الحساسية.' : 'Allergy updated successfully.', 'allergy'=>['id'=>$allergy->id,'name'=>$allergy->{$locale === 'ar' ? 'name_ar' : 'name'},'description'=>$allergy->{$locale === 'ar' ? 'description_ar' : 'description'},'locale'=>$locale,'slug'=>$allergy->slug,'icon'=>$allergy->icon,'is_active'=>$allergy->is_active]]);
    }

    public function destroy(Allergy $allergy): JsonResponse
    {
        if ($allergy->users()->exists()) {
            return response()->json(['message' => 'Cannot delete an allergy selected by users.'], 409);
        }

        $allergy->delete();

        return response()->json(['message' => 'Allergy deleted successfully.']);
    }
}
