"""Create a small bilingual import from the supplied Kaggle recipe archive."""

import ast
import csv
import io
import json
import zipfile
from pathlib import Path

ARCHIVE = Path.home() / "Downloads" / "archive (5).zip"
OUT = Path(__file__).with_name("kaggle_levantine_recipes.json")
IMAGE_DIR = Path(__file__).parents[3] / "public" / "images" / "recipes"
DATASET_URL = "https://www.kaggle.com/datasets/pes12017000148/food-ingredients-and-recipe-dataset-with-images"

META = {
    "Muhammara": ("Levantine", "محمرة", "A Levantine roasted pepper and walnut dip.", "غموس شامي من الفلفل المشوي والجوز ودبس الرمان.", ["حمّصي الجوز حتى يكتسب لوناً ذهبياً.", "اشوي الفلفل حتى يتفحم سطحه، ثم غطيه قليلاً وانزعي القشرة والبذور.", "اخلطي الفلفل مع فتات الخبز والزيت والفلفل الحلبي والطحينة والليمون والبابريكا والجوز ودبس الرمان حتى يصبح ناعماً. تبّليه بالملح.", "قدميه مع دبس الرمان والجوز المفروم."], 20, 20, 6, "easy"),
    "Crispy Pita with Chickpeas and Yogurt (Fattet Hummus)": ("Levantine", "فتة حمص", "A Levantine bowl of crisp pita, chickpeas, lemon yogurt, and toasted nuts.", "فتة شامية من الخبز المحمص والحمص واللبن بالليمون والمكسرات المحمصة.", ["سخني الحمص مع فص ثوم وزيت الزيتون وماء يغطيه حتى تظهر فقاعات قليلة، ثم ارفعيه عن النار.", "حمصي قطع الخبز بالفرن مع الزيت والملح حتى تصبح ذهبية ومقرمشة.", "اخلطي اللبن مع الثوم المبشور وعصير الليمون والملح.", "وزعي الخبز والحمص واللبن في أوعية، ثم أضيفي الكاجو المحمص والزبدة البنية ورشة سماق."], 20, 20, 4, "medium"),
    "Middle Eastern Limonana": ("Levantine", "ليمون بالنعناع", "A refreshing Middle Eastern lemon and mint drink.", "شراب منعش من الليمون والنعناع على الطريقة الشامية.", ["اخلطي عصير الليمون والنعناع والسكر ونصف كوب من الماء في الخلاط حتى يتجانس.", "صفي المزيج، ثم اخلطيه مع بقية الماء.", "قدميه بارداً مع مكعبات الثلج."], 15, 0, 4, "easy"),
    "Spiced Moroccan Vegetable Soup with Chickpeas, Cilantro, and Lemon (Harira)": ("Moroccan", "حريرة مغربية", "A Moroccan tomato, chickpea, and lentil soup with herbs and lemon.", "شوربة مغربية من الطماطم والحمص والعدس والأعشاب والليمون.", ["شوحي البصل والكرفس والجزر بزيت الزيتون حتى يلين البصل.", "أضيفي الكركم والكمون والهريسة والملح ونصف كمية البقدونس والكزبرة والطماطم والمرق، واتركيها حتى تغلي.", "أضيفي الحمص المنقوع واطهيه، ثم أضيفي العدس واتركي الشوربة حتى ينضج الحمص والعدس.", "اخلطي الدقيق والبيض وعصير الليمون مع الماء وأضيفيها إلى الشوربة. اطهيها خمس دقائق وقدميها مع بقية الأعشاب."], 25, 55, 6, "medium"),
    "Man'oushe with Za'atar Oil, Tomatoes, and Cucumber": ("Lebanese", "منقوشة بالزعتر والطماطم والخيار", "Lebanese flatbreads topped with za'atar oil and a fresh tomato-cucumber salad.", "مناقيش لبنانية بزيت الزعتر، تقدم مع سلطة الطماطم والخيار والنعناع.", ["ذوبي الخميرة والسكر في ماء دافئ واتركيها حتى تظهر رغوة.", "اخلطي الدقيق والملح، ثم أضيفي خليط الخميرة والزيت والماء واعجني حتى تصبح العجينة مرنة. غطيها واتركيها حتى يتضاعف حجمها.", "اخلطي الزعتر بزيت الزيتون. قسمي العجين إلى أربع كرات وافرديها دوائر.", "ادهني العجين بزيت الزعتر واخبزي كل قطعة على حجر أو صينية ساخنة حتى تنتفخ وتتحمر الحواف.", "اخلطي الخيار والطماطم والنعناع وعصير الليمون والملح والفلفل، ثم وزعيها فوق المناقيش الدافئة."], 120, 20, 4, "medium"),
    "Shakshuka (Baked Eggs With Spicy Tomato Sauce)": ("Levantine", "شكشوكة بالبيض وصلصة الطماطم الحارة", "Eggs baked in a spiced tomato sauce and served with pita.", "بيض مطهو في صلصة طماطم متبلة، يقدم مع خبز البيتا.", ["اطهي الثوم والطماطم والفلفل والتوابل بزيت الزيتون على نار هادئة حتى تلين الطماطم.", "اهرسي الصلصة بالخلاط اليدوي، ثم أضيفي الليمون والملح والفلفل.", "اسكبي الصلصة في طبق فرن، واصنعي تجاويف للبيض ثم ضعي البيض فيها.", "اخبزي حتى يتماسك بياض البيض ويبقى الصفار طرياً. قدميه مع خبز البيتا وزوغ حسب الوصفة."], 20, 40, 6, "medium"),
    "Mujadara": ("Levantine", "مجدرة", "A Levantine lentil and rice dish topped with deeply browned onions.", "طبق شامي من العدس والأرز يعلوه البصل المحمر.", ["اطهي البصل ببطء في زيت الزيتون حتى يصبح ذهبياً، ثم تبليه بالملح والفلفل.", "اسلقي العدس حتى يقترب من النضج، ثم أضيفي الأرز ونصف كمية البصل والماء والتوابل.", "غطي القدر واطهي على نار هادئة حتى ينضج العدس والأرز، ثم اتركيه مغطى خمس دقائق.", "قدمي المجدرة مع بقية البصل المحمر، ويمكن تقديم اللبن بجانبها."], 15, 45, 4, "easy"),
    "Lebanese Style Stuffed Eggplant": ("Lebanese", "باذنجان محشي على الطريقة اللبنانية", "Lebanese-style baby eggplants stuffed with rice and meat and simmered in tomato sauce.", "حبات باذنجان صغيرة محشوة بالأرز واللحم، مطهوة بصلصة الطماطم على الطريقة اللبنانية.", ["افرغي حبات الباذنجان مع إبقاء طبقة من اللب حول الجوانب.", "اغسلي الأرز. حمصي الصنوبر بالزيت، ثم اطهي البصل والثوم وأضيفي المرق والطماطم والملح والفلفل.", "اخلطي الأرز واللحم والبهار الحلو مع جزء من خليط البصل والصنوبر، ثم احشي الباذنجان دون ضغط الحشوة.", "ضعي الباذنجان في صلصة الطماطم واطهيه مغطى حتى ينضج الأرز واللحم.", "أضيفي الليمون والبقدونس وقدميه."], 30, 60, 6, "medium"),
}

def main():
    if not ARCHIVE.exists():
        raise SystemExit(f"Archive not found: {ARCHIVE}")
    IMAGE_DIR.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(ARCHIVE) as archive:
        with archive.open("Food Ingredients and Recipe Dataset with Image Name Mapping.csv") as source:
            reader = csv.DictReader(io.TextIOWrapper(source, encoding="utf-8-sig", errors="replace", newline=""))
            wanted = set(META)
            rows = {}
            for row in reader:
                if row.get("Title") in wanted:
                    rows[row["Title"]] = row

        missing = set(META) - set(rows)
        if missing:
            raise SystemExit(f"Missing selected recipes: {sorted(missing)}")

        recipes = []
        for title, (category, title_ar, description, description_ar, instructions_ar, prep, cook, servings, difficulty) in META.items():
            row = rows[title]
            image_name = row["Image_Name"]
            member = f"Food Images/Food Images/{image_name}.jpg"
            image_path = IMAGE_DIR / f"{image_name}.jpg"
            image_path.write_bytes(archive.read(member))
            recipes.append({
                "title": title,
                "title_ar": title_ar,
                "description": description + " Preparation time, cooking time, and serving yield are estimates; the dataset did not specify them.",
                "description_ar": description_ar + " أوقات التحضير والطهي وعدد الحصص تقديرية لأن المصدر لم يذكرها.",
                "instructions": row["Instructions"],
                "instructions_ar": instructions_ar,
                "ingredients": ast.literal_eval(row["Ingredients"]),
                "category": category,
                "preparation_time": prep,
                "cooking_time": cook,
                "servings": servings,
                "difficulty": difficulty,
                "status": "draft",
                "image": f"/images/recipes/{image_name}.jpg",
                "source_url": DATASET_URL,
                "source_name": "Food Ingredients and Recipes Dataset with Images (Kaggle), CC BY-SA 3.0",
                "meal_types": ["lunch", "dinner"] if cook else ["snack"],
                "tags": ["traditional-levantine", "dataset-import"],
            })
    OUT.write_text(json.dumps({"source": DATASET_URL, "license": "CC BY-SA 3.0", "recipes": recipes}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Prepared {len(recipes)} bilingual draft recipes and their recipe photos at {OUT}")

if __name__ == "__main__":
    main()
