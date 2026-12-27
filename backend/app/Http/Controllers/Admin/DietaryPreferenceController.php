<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreDietaryPreferenceRequest;
use App\Http\Requests\Admin\UpdateDietaryPreferenceRequest;
use App\Models\DietaryPreference;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use App\Support\RecipeLocale;

class DietaryPreferenceController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $locale=RecipeLocale::fromRequest($request);$nameField=$locale==='ar'?'name_ar':'name';$filters = $request->validate(['search' => ['nullable', 'string', 'max:255'], 'is_active' => ['nullable', 'boolean']]);
        $query = DietaryPreference::query()->withCount(['users', 'recipes']);
        if (! empty($filters['search'])) {
            $search = $filters['search'];
            $query->where(fn ($q) => $q->where($nameField, 'like', "%{$search}%")
                ->orWhere('slug', 'like', "%{$search}%"));
        }
        if (array_key_exists('is_active', $filters) && $filters['is_active'] !== null) {
            $query->where('is_active', $filters['is_active']);
        }

        return response()->json($query->orderByDesc('id')->paginate(10)->withQueryString());
    }

    public function store(StoreDietaryPreferenceRequest $request): JsonResponse
    {
        $data=$request->validated();$locale=$data['locale'];unset($data['locale']);$data[$locale==='ar'?'name_ar':'name']=$data['name'];$data[$locale==='ar'?'name':'name_ar']='';if(array_key_exists('description',$data)&&$locale==='ar'){$data['description_ar']=$data['description'];unset($data['description']);}
        return response()->json([
            'message' => 'Dietary preference created successfully.',
            'dietary_preference' => DietaryPreference::create($data),
        ], 201);
    }

    public function show(Request $request, DietaryPreference $dietaryPreference): JsonResponse
    {
        return response()->json(['dietary_preference' => $dietaryPreference->loadCount(['users', 'recipes'])]);
    }

    public function update(UpdateDietaryPreferenceRequest $request, DietaryPreference $dietaryPreference): JsonResponse
    {
        $data=$request->validated();$locale=$data['locale'];unset($data['locale']);if(array_key_exists('name',$data)){if($locale==='ar')$data['name_ar']=$data['name'];else $data['name']=$data['name'];if($locale==='ar')unset($data['name']);}if(array_key_exists('description',$data)&&$locale==='ar'){$data['description_ar']=$data['description'];unset($data['description']);}$dietaryPreference->update($data);

        return response()->json([
            'message' => 'Dietary preference updated successfully.',
            'dietary_preference' => $dietaryPreference->fresh(),
        ]);
    }

    public function destroy(DietaryPreference $dietaryPreference): JsonResponse
    {
        if ($dietaryPreference->users()->exists() || $dietaryPreference->recipes()->exists()) {
            return response()->json(['message' => 'Cannot delete a dietary preference assigned to users or recipes.'], 409);
        }

        $dietaryPreference->delete();

        return response()->json(['message' => 'Dietary preference deleted successfully.']);
    }
}
