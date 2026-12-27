"""Extract selected SR Legacy records into the small runtime seed JSON."""

import json
import sys
import zipfile
from pathlib import Path

archive = Path(sys.argv[1])
output = Path(__file__).with_name("ingredient_nutrition_usda.json")

# FDC identifiers are recorded per canonical ingredient to make every imported
# value auditable. Proxy records are identified explicitly and must not be read
# as exact matches for the full ingredient name.
records = {
    "all-purpose flour": (168894, "direct"),
    "allspice": (171315, "direct"),
    "almonds": (170567, "direct"),
    "barbecue sauce": (174523, "generic"),
    "baking soda": (175040, "direct"),
    "black pepper": (170931, "direct"),
    "broccoli": (170379, "direct"),
    "bulgur": (170688, "dry form"),
    "cauliflower": (169986, "direct"),
    "chicken breast": (171077, "skinless boneless raw"),
    "chickpeas": (173757, "cooked boiled without salt"),
    "cucumber": (168409, "raw with peel"),
    "cilantro": (169997, "direct"),
    "cinnamon": (171320, "ground"),
    "coriander": (170922, "seed spice"),
    "corn oil": (171029, "direct"),
    "cornstarch": (169698, "direct"),
    "cumin": (170923, "seed spice"),
    "dill": (172233, "fresh"),
    "dried oregano": (171328, "direct"),
    "eggplant": (169228, "raw"),
    "fava beans": (173753, "cooked boiled without salt"),
    "garlic": (169230, "raw"),
    "ghee": (171314, "direct"),
    "greek yogurt": (171304, "plain whole milk"),
    "green bell pepper": (170427, "raw"),
    "ground cardamom": (170919, "generic spice record"),
    "lamb": (172496, "lamb shoulder, trimmed, raw"),
    "lemon": (167746, "raw without peel"),
    "lemon juice": (167747, "raw"),
    "mint": (173475, "fresh spearmint"),
    "olive oil": (171413, "direct"),
    "onion": (170000, "raw"),
    "paprika": (171329, "direct"),
    "parsley": (170416, "fresh"),
    "pine nuts": (170591, "dried"),
    "plain yogurt": (171284, "whole milk"),
    "red pepper flakes": (170932, "proxy: red or cayenne pepper"),
    "rice": (168877, "white long-grain raw enriched"),
    "salt": (173468, "table salt"),
    "sesame seeds": (170150, "whole dried"),
    "tahini": (168604, "generic tahini"),
    "tomato": (170457, "raw"),
    "tomato paste": (170459, "canned without added salt"),
    "turmeric": (172231, "ground"),
    "water": (173647, "tap drinking water"),
    "white pepper": (170933, "direct"),
    "white sugar": (169655, "granulated"),
    "white vinegar": (172237, "distilled"),
    "whole wheat flour": (168893, "whole-grain wheat flour"),
    "yeast": (175043, "active dry baker's yeast"),
    "zucchini": (169291, "raw with skin"),
    "chicken stock": (172884, "home-prepared chicken stock"),
    "bay leaf": (170917, "spice record"),
    "cooking oil": (172370, "proxy: refined soybean oil"),
    "oil": (172370, "proxy: refined soybean oil"),
}

nutrient_fields = {
    1008: "calories_per_100g",
    1003: "protein_per_100g",
    1005: "carbohydrates_per_100g",
    1004: "fat_per_100g",
    1079: "fiber_per_100g",
}

with zipfile.ZipFile(archive) as zf, zf.open(zf.namelist()[0]) as stream:
    payload = json.load(stream)

by_id = {food["fdcId"]: food for food in payload.get("SRLegacyFoods", [])}
result = {
    "source": "USDA FoodData Central SR Legacy, April 2018",
    "source_url": "https://fdc.nal.usda.gov/download-datasets/",
    "basis": "Nutrient values per 100 g edible portion. Energy uses USDA kcal nutrient 1008.",
    "records": [],
    "not_matched": [
        "chile sauce", "dark soy sauce", "garam masala", "jameed",
        "sumac", "taboon bread", "zaatar",
    ],
}

for name, (fdc_id, match_note) in records.items():
    food = by_id.get(fdc_id)
    if not food:
        raise SystemExit(f"FDC ID {fdc_id} missing for {name}")
    nutrients = {n.get("nutrient", {}).get("id"): n.get("amount") for n in food.get("foodNutrients", [])}
    values = {}
    for nutrient_id, field in nutrient_fields.items():
        amount = nutrients.get(nutrient_id)
        values[field] = round(float(amount), 2) if amount is not None else None
    result["records"].append({
        "name": name,
        "fdc_id": fdc_id,
        "food_description": food["description"],
        "match_note": match_note,
        "nutrition": values,
    })

# Region-specific/product-specific references not present in SR Legacy.
result["records"].extend([
    {
        "name": "shrak flatbread",
        "fdc_id": None,
        "food_description": "Jordanian shrak bread, official product booklet",
        "source_url": "https://opendata.gov.jo/dataset/MIGRATED-620-2024/resource/b8b3a325-1a07-4287-a4a8-9fd8c8f4e6be/download/value-chain-processed-food-product-booklet_shrak-bread-1.pdf?increment=true",
        "match_note": "Jordan-specific reference; source does not report fiber",
        "nutrition": {"calories_per_100g": 339.0, "protein_per_100g": 8.0, "carbohydrates_per_100g": 56.0, "fat_per_100g": 8.5, "fiber_per_100g": None},
    },
    {
        "name": "freekeh",
        "fdc_id": None,
        "food_description": "Belazu cracked freekeh product specification",
        "source_url": "https://www.elmvalley.co.uk/uploads/productpdf/GRN014_%201%2C8%20kg%20Cracked%20Freekeh.pdf",
        "match_note": "brand-specific dry freekeh values; composition can vary by product",
        "nutrition": {"calories_per_100g": 368.0, "protein_per_100g": 13.1, "carbohydrates_per_100g": 63.0, "fat_per_100g": 5.8, "fiber_per_100g": 5.9},
    },
])

output.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(f"Wrote {len(result['records'])} selected nutrient records to {output}")
print(f"Still unmatched: {', '.join(result['not_matched'])}")
