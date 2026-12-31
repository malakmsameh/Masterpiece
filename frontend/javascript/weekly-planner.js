(() => {
    'use strict';
    const words = {"title":["Plan your week with Tabkha","\u0623\u0633\u0628\u0648\u0639\u0643 \u0639\u0644\u0649 \u0633\u0641\u0631\u0629 \u0637\u0628\u062e\u0629"],"desc":["Jordanian and Levantine recipes for your goals and schedule. Swap dishes and save your week.","\u0645\u0646 \u0642\u0644\u0627\u064a\u0629 \u0627\u0644\u0628\u0646\u062f\u0648\u0631\u0629 \u0644\u0644\u0641\u0631\u064a\u0643\u0629: \u0648\u0635\u0641\u0627\u062a \u0623\u0631\u062f\u0646\u064a\u0629 \u0648\u0634\u0627\u0645\u064a\u0629 \u0628\u062a\u0646\u0627\u0633\u0628 \u0647\u062f\u0641\u0643 \u0648\u0648\u0642\u062a\u0643. \u0628\u062f\u0651\u0644\u064a \u0627\u0644\u0644\u064a \u0628\u062f\u0643 \u0625\u064a\u0627\u0647 \u0648\u0627\u062d\u0641\u0638\u064a \u0623\u0633\u0628\u0648\u0639\u0643."],"setupTitle":["Make Tabkha yours","\u062e\u0644\u0651\u064a \u0637\u0628\u062e\u0629 \u062a\u0646\u0627\u0633\u0628\u0643"],"setupDesc":["Choose what you want from meal planning. You can skip this and change it later.","\u0627\u062e\u062a\u0627\u0631\u064a \u0634\u0648 \u0628\u062f\u0651\u0643 \u0645\u0646 \u0645\u062e\u0637\u0651\u0637 \u0627\u0644\u0648\u062c\u0628\u0627\u062a. \u0628\u062a\u0642\u062f\u0631\u064a \u062a\u062a\u062e\u0637\u0651\u064a \u0647\u0627\u0644\u062e\u0637\u0648\u0629 \u0648\u062a\u0639\u062f\u0651\u0644\u064a\u0647\u0627 \u0628\u0639\u062f\u064a\u0646."],"goal":["Your goal","\u0647\u062f\u0641\u0643"],"balanced":["Balanced meal ideas","\u0623\u0641\u0643\u0627\u0631 \u0648\u062c\u0628\u0627\u062a \u0645\u062a\u0648\u0627\u0632\u0646\u0629"],"lose":["Lose weight","\u0646\u0632\u0648\u0644 \u0627\u0644\u0648\u0632\u0646"],"gain":["Gain weight","\u0632\u064a\u0627\u062f\u0629 \u0627\u0644\u0648\u0632\u0646"],"maintain":["Maintain weight","\u0627\u0644\u0645\u062d\u0627\u0641\u0638\u0629 \u0639\u0644\u0649 \u0627\u0644\u0648\u0632\u0646"],"bulk":["Build muscle","\u0628\u0646\u0627\u0621 \u0627\u0644\u0639\u0636\u0644\u0627\u062a"],"optional":["Optional details","\u062a\u0641\u0627\u0635\u064a\u0644 \u0627\u062e\u062a\u064a\u0627\u0631\u064a\u0629"],"adult":["I am 20 or older","\u0639\u0645\u0631\u064a \u0662\u0660 \u0633\u0646\u0629 \u0623\u0648 \u0623\u0643\u062b\u0631"],"adultRule":["Weight goals and calorie targets are available for ages 20+.","\u0623\u0647\u062f\u0627\u0641 \u0627\u0644\u0648\u0632\u0646 \u0648\u0627\u0644\u0633\u0639\u0631\u0627\u062a \u0644\u0644\u0623\u0639\u0645\u0627\u0631 \u0662\u0660 \u0633\u0646\u0629 \u0648\u0641\u0648\u0642."],"target":["Daily calories you already aim for","\u0647\u062f\u0641 \u0627\u0644\u0633\u0639\u0631\u0627\u062a \u0627\u0644\u064a\u0648\u0645\u064a\u060c \u0625\u0630\u0627 \u0639\u0646\u062f\u0643 \u0647\u062f\u0641 \u0645\u062d\u062f\u0651\u062f"],"time":["Maximum cooking time in minutes","\u0623\u0642\u0635\u0649 \u0648\u0642\u062a \u0644\u0644\u062a\u062d\u0636\u064a\u0631 \u0648\u0627\u0644\u0637\u0628\u062e \u0628\u0627\u0644\u062f\u0642\u0627\u0626\u0642"],"diet":["Eating preferences","\u062a\u0641\u0636\u064a\u0644\u0627\u062a \u0627\u0644\u0623\u0643\u0644"],"allergies":["Food allergies","\u0627\u0644\u062d\u0633\u0627\u0633\u064a\u0629 \u0627\u0644\u063a\u0630\u0627\u0626\u064a\u0629"],"allergyNote":["If you record an allergy, use the manual planner. The catalog cannot verify allergy safety.","\u0625\u0630\u0627 \u0639\u0646\u062f\u0643 \u062d\u0633\u0627\u0633\u064a\u0629 \u0645\u0633\u062c\u0651\u0644\u0629\u060c \u0627\u0633\u062a\u062e\u062f\u0645\u064a \u0627\u0644\u0645\u062e\u0637\u0651\u0637 \u0627\u0644\u064a\u062f\u0648\u064a. \u0645\u0627 \u0628\u0646\u0642\u062f\u0631 \u0646\u062a\u062d\u0642\u0651\u0642 \u0645\u0646 \u0633\u0644\u0627\u0645\u0629 \u0627\u0644\u0648\u0635\u0641\u0627\u062a \u0644\u0644\u062d\u0633\u0627\u0633\u064a\u0629."],"save":["Save preferences","\u0627\u062d\u0641\u0638\u064a \u062a\u0641\u0636\u064a\u0644\u0627\u062a\u0643"],"skip":["Skip for now","\u062a\u062e\u0637\u0651\u064a \u0647\u0644\u0627"],"back":["Back to Tabkha","\u0627\u0631\u062c\u0639\u064a \u0644\u0637\u0628\u062e\u0629"],"settings":["Planning preferences","\u062a\u0641\u0636\u064a\u0644\u0627\u062a \u0627\u0644\u062a\u062e\u0637\u064a\u0637"],"startDate":["Starting date","\u062a\u0627\u0631\u064a\u062e \u0627\u0644\u0628\u062f\u0627\u064a\u0629"],"meals":["Ideas per day","\u0627\u0642\u062a\u0631\u0627\u062d\u0627\u062a \u0628\u0627\u0644\u064a\u0648\u0645"],"generate":["Build my week","\u062c\u0647\u0651\u0632\u064a \u062e\u0637\u0629 \u0623\u0633\u0628\u0648\u0639\u064a"],"loading":["Getting your planner ready\u2026","\u062c\u0627\u0631\u064d \u062a\u062c\u0647\u064a\u0632 \u0627\u0644\u0645\u062e\u0637\u0651\u0637\u2026"],"waiting":["Choosing recipes for your week\u2026","\u062c\u0627\u0631\u064d \u0627\u062e\u062a\u064a\u0627\u0631 \u0648\u0635\u0641\u0627\u062a \u0623\u0633\u0628\u0648\u0639\u0643\u2026"],"saving":["Saving\u2026","\u062c\u0627\u0631\u064d \u0627\u0644\u062d\u0641\u0638\u2026"],"preview":["Your weekly preview","\u0645\u0639\u0627\u064a\u0646\u0629 \u0623\u0633\u0628\u0648\u0639\u0643"],"apply":["Use this draft","\u0627\u0633\u062a\u062e\u062f\u0645\u064a \u0647\u0627\u0644\u0645\u0633\u0648\u062f\u0651\u0629"],"applyNote":["Nothing is saved until you review the draft and save it in the planner.","\u0645\u0627 \u0628\u064a\u0646\u062d\u0641\u0638 \u0634\u064a \u0625\u0644\u0627 \u0644\u0645\u0627 \u062a\u0631\u0627\u062c\u0639\u064a \u0627\u0644\u0645\u0633\u0648\u062f\u0651\u0629 \u0648\u062a\u0643\u0628\u0633\u064a \u062d\u0641\u0638 \u0628\u0627\u0644\u0645\u062e\u0637\u0651\u0637."],"estimate":["Totals cover these suggestions only, not a full day\u2019s nutrition.","\u0627\u0644\u0645\u062c\u0645\u0648\u0639 \u0644\u0647\u0627\u0644\u0648\u062c\u0628\u0627\u062a \u0628\u0633\u060c \u0645\u0634 \u0644\u0643\u0644 \u0623\u0643\u0644 \u0627\u0644\u064a\u0648\u0645."],"aiSource":["Recipes from the Tabkha catalog.","\u0648\u0635\u0641\u0627\u062a \u0645\u0646 \u0645\u0637\u0628\u062e \u0637\u0628\u062e\u0629."],"catalogSource":["These catalog suggestions did not use a weekly preview.","\u0647\u0627\u064a \u0627\u0642\u062a\u0631\u0627\u062d\u0627\u062a \u0645\u0646 \u0645\u0637\u0628\u062e \u0637\u0628\u062e\u0629\u060c \u0648\u0645\u0627 \u0627\u0646\u062d\u0633\u0628\u062a \u0645\u0646 \u0631\u0635\u064a\u062f\u0643 \u0627\u0644\u0623\u0633\u0628\u0648\u0639\u064a."],"serve":["servings","\u062d\u0635\u0635"],"kcal":["kcal","\u0633\u0639\u0631\u0629"],"protein":["g protein","\u063a \u0628\u0631\u0648\u062a\u064a\u0646"],"free":["Tabkha Free","\u0637\u0628\u062e\u0629 \u0627\u0644\u0645\u062c\u0627\u0646\u064a"],"plus":["Tabkha Plus","\u0637\u0628\u062e\u0629 \u0628\u0644\u0633"],"remaining":["Weekly previews left","\u0645\u0639\u0627\u064a\u0646\u0627\u062a \u0645\u062a\u0628\u0642\u064a\u0629 \u0647\u0627\u0644\u0623\u0633\u0628\u0648\u0639"],"trial":["Try Plus for 7 days","\u062c\u0631\u0651\u0628\u064a \u0628\u0644\u0633 \u0645\u062c\u0627\u0646\u064b\u0627 \u0667 \u0623\u064a\u0627\u0645"],"trialInfo":["Free demo trial. No card, charge, or renewal.","\u062a\u062c\u0631\u0628\u0629 \u0645\u062c\u0627\u0646\u064a\u0629 \u0644\u0644\u062f\u064a\u0645\u0648\u060c \u0628\u062f\u0648\u0646 \u0628\u0637\u0627\u0642\u0629 \u0623\u0648 \u062f\u0641\u0639 \u0623\u0648 \u062a\u062c\u062f\u064a\u062f \u062a\u0644\u0642\u0627\u0626\u064a."],"trialOn":["Plus trial activated.","\u062a\u0641\u0639\u0651\u0644\u062a \u062a\u062c\u0631\u0628\u0629 \u0628\u0644\u0633."],"trialEnds":["Access ends","\u064a\u0646\u062a\u0647\u064a \u0627\u0644\u0627\u0634\u062a\u0631\u0627\u0643"],"upgrade":["Plus unlocks the full week and up to three ideas per day.","\u0628\u0644\u0633 \u0628\u064a\u0641\u062a\u062d \u0627\u0644\u0623\u0633\u0628\u0648\u0639 \u0643\u0627\u0645\u0644 \u0648\u0644\u062d\u062f \u0663 \u0627\u0642\u062a\u0631\u0627\u062d\u0627\u062a \u0628\u0627\u0644\u064a\u0648\u0645."],"error":["Couldn\u2019t complete that. Try again.","\u0645\u0627 \u0642\u062f\u0631\u0646\u0627 \u0646\u0643\u0645\u0651\u0644. \u062c\u0631\u0651\u0628\u064a \u0645\u0631\u0629 \u062b\u0627\u0646\u064a\u0629."],"retry":["Retry","\u062d\u0627\u0648\u0644\u064a \u0645\u0631\u0629 \u062b\u0627\u0646\u064a\u0629"],"blocked":["Choose balanced meals or complete the age confirmation in preferences.","\u0627\u062e\u062a\u0627\u0631\u064a \u0648\u062c\u0628\u0627\u062a \u0645\u062a\u0648\u0627\u0632\u0646\u0629\u060c \u0623\u0648 \u0623\u0643\u0651\u062f\u064a \u0639\u0645\u0631\u0643 \u0645\u0646 \u0627\u0644\u062a\u0641\u0636\u064a\u0644\u0627\u062a."],"range":["Choose a date between today and 90 days from now.","\u0627\u062e\u062a\u0627\u0631\u064a \u062a\u0627\u0631\u064a\u062e \u0645\u0646 \u0627\u0644\u064a\u0648\u0645 \u0644\u062d\u062f\u0651 \u0669\u0660 \u064a\u0648\u0645."],"insufficient":["Not enough recipes match your choices. Try all cuisines, a longer cooking time, or the manual planner.","\u0645\u0627 \u0641\u064a \u0648\u0635\u0641\u0627\u062a \u0643\u0641\u0627\u064a\u0629 \u0628\u062a\u0646\u0627\u0633\u0628 \u062e\u064a\u0627\u0631\u0627\u062a\u0643. \u062c\u0631\u0651\u0628\u064a \u0643\u0644 \u0627\u0644\u0645\u0637\u0627\u0628\u062e\u060c \u0623\u0648 \u0648\u0642\u062a \u0637\u0628\u062e \u0623\u0637\u0648\u0644\u060c \u0623\u0648 \u062e\u0637\u0651\u0637\u064a \u064a\u062f\u0648\u064a\u064b\u0627."],"quota":["You\u2019ve used this week\u2019s previews. You can still plan meals manually.","\u0627\u0633\u062a\u062e\u062f\u0645\u062a\u064a \u0645\u0639\u0627\u064a\u0646\u0627\u062a \u0647\u0627\u0644\u0623\u0633\u0628\u0648\u0639. \u0644\u0633\u0647 \u0628\u062a\u0642\u062f\u0631\u064a \u062a\u062e\u0637\u0637\u064a \u0648\u062c\u0628\u0627\u062a\u0643 \u064a\u062f\u0648\u064a\u064b\u0627."],"draftName":["Suggested week","\u0623\u0633\u0628\u0648\u0639 \u0645\u0642\u062a\u0631\u062d"],"replace":["Replace the unsaved changes with this draft? Saved plans will not change.","\u062a\u0633\u062a\u0628\u062f\u0644\u064a \u0627\u0644\u062a\u0639\u062f\u064a\u0644\u0627\u062a \u0627\u0644\u0644\u064a \u0644\u0633\u0647 \u0645\u0627 \u0627\u0646\u062d\u0641\u0638\u062a \u0628\u0647\u0627\u064a \u0627\u0644\u0645\u0633\u0648\u062f\u0651\u0629\u061f \u0627\u0644\u062e\u0637\u0637 \u0627\u0644\u0645\u062d\u0641\u0648\u0638\u0629 \u0645\u0627 \u0631\u062d \u062a\u062a\u063a\u064a\u0651\u0631."],"manual":["Build a plan manually","\u0627\u0639\u0645\u0644\u064a \u062e\u0637\u0629 \u064a\u062f\u0648\u064a\u064b\u0627"],"done":["Draft added to the planner. Review it and save when ready.","\u0627\u0644\u0645\u0633\u0648\u062f\u0651\u0629 \u0635\u0627\u0631\u062a \u0628\u0627\u0644\u0645\u062e\u0637\u0651\u0637. \u0631\u0627\u062c\u0639\u064a\u0647\u0627 \u0648\u0627\u062d\u0641\u0638\u064a\u0647\u0627 \u0644\u0645\u0627 \u062a\u0643\u0648\u0646\u064a \u062c\u0627\u0647\u0632\u0629."],"limited":["Free includes one suggested dish in the one-day preview.","\u0627\u0644\u0645\u062c\u0627\u0646\u064a \u0628\u064a\u0634\u0645\u0644 \u0648\u062c\u0628\u0629 \u0645\u0642\u062a\u0631\u062d\u0629 \u0648\u0627\u062d\u062f\u0629 \u0628\u0645\u0639\u0627\u064a\u0646\u0629 \u064a\u0648\u0645 \u0648\u0627\u062d\u062f."],"feature":["Weekly planner","\u0627\u0644\u0645\u062e\u0637\u0651\u0637 \u0627\u0644\u0623\u0633\u0628\u0648\u0639\u064a"],"lookupError":["Couldn\u2019t load food preferences. Retry before changing them.","\u0645\u0627 \u0642\u062f\u0631\u0646\u0627 \u0646\u062d\u0645\u0651\u0644 \u062a\u0641\u0636\u064a\u0644\u0627\u062a \u0627\u0644\u0623\u0643\u0644. \u062d\u0627\u0648\u0644\u064a \u0645\u0631\u0629 \u062b\u0627\u0646\u064a\u0629 \u0642\u0628\u0644 \u062a\u0639\u062f\u064a\u0644\u0647\u0627."],"signIn":["Sign in again to keep planning.","\u0633\u062c\u0651\u0644\u064a \u0627\u0644\u062f\u062e\u0648\u0644 \u0645\u0646 \u062c\u062f\u064a\u062f \u0639\u0634\u0627\u0646 \u062a\u0643\u0645\u0651\u0644\u064a."],"brand":["TABKHA \u00b7 WEEKLY MEALS","\u0637\u0628\u062e\u0629 \u00b7 \u062a\u062e\u0637\u064a\u0637 \u0623\u0633\u0628\u0648\u0639\u064a"],"cuisine":["Cuisine","\u0646\u0648\u0639 \u0627\u0644\u0645\u0637\u0628\u062e"],"levantine":["Jordanian & Levantine","\u0623\u0631\u062f\u0646\u064a \u0648\u0634\u0627\u0645\u064a"],"allCuisines":["All cuisines","\u0643\u0644 \u0627\u0644\u0645\u0637\u0627\u0628\u062e"],"method":["How your plan is made","\u0643\u064a\u0641 \u0628\u0646\u062c\u0647\u0651\u0632 \u062e\u0637\u062a\u0643\u061f"],"methodText":["Tabkha uses automated tools, including AI, to select and organize published recipes. These are meal ideas, not a personalized diet or a dietitian review.","\u0637\u0628\u062e\u0629 \u0628\u062a\u0633\u062a\u062e\u062f\u0645 \u0623\u062f\u0648\u0627\u062a \u0622\u0644\u064a\u0629\u060c \u0645\u0646\u0647\u0627 \u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064a\u060c \u0644\u062a\u0631\u062a\u064a\u0628 \u0648\u0635\u0641\u0627\u062a \u0645\u0646\u0634\u0648\u0631\u0629 \u062d\u0633\u0628 \u062e\u064a\u0627\u0631\u0627\u062a\u0643. \u0647\u0627\u064a \u0623\u0641\u0643\u0627\u0631 \u0648\u062c\u0628\u0627\u062a\u060c \u0645\u0634 \u0646\u0638\u0627\u0645 \u063a\u0630\u0627\u0626\u064a \u0634\u062e\u0635\u064a \u0623\u0648 \u0645\u0631\u0627\u062c\u0639\u0629 \u0645\u0646 \u0623\u062e\u0635\u0627\u0626\u064a \u062a\u063a\u0630\u064a\u0629."],"dataText":["Nutrition estimates use ingredient values and portions recorded in Tabkha. The WHO link is general guidance, not an endorsement of these plans.","\u0642\u064a\u0645 \u0627\u0644\u062a\u063a\u0630\u064a\u0629 \u062a\u0642\u0631\u064a\u0628\u064a\u0629 \u0648\u0645\u0646\u062d\u0633\u0628\u0647\u0627 \u0645\u0646 \u0627\u0644\u0645\u0643\u0648\u0651\u0646\u0627\u062a \u0648\u0627\u0644\u062d\u0635\u0635 \u0627\u0644\u0645\u0633\u062c\u0651\u0644\u0629 \u0628\u0637\u0628\u062e\u0629. \u0631\u0627\u0628\u0637 \u0645\u0646\u0638\u0645\u0629 \u0627\u0644\u0635\u062d\u0629 \u0627\u0644\u0639\u0627\u0644\u0645\u064a\u0629 \u0644\u0644\u0625\u0631\u0634\u0627\u062f \u0627\u0644\u0639\u0627\u0645\u060c \u0645\u0634 \u0627\u0639\u062a\u0645\u0627\u062f \u0644\u0644\u062e\u0637\u0637."],"who":["WHO healthy eating guidance","\u0625\u0631\u0634\u0627\u062f\u0627\u062a \u0627\u0644\u0623\u0643\u0644 \u0627\u0644\u0635\u062d\u064a \u0645\u0646 \u0645\u0646\u0638\u0645\u0629 \u0627\u0644\u0635\u062d\u0629 \u0627\u0644\u0639\u0627\u0644\u0645\u064a\u0629"],"shopping":["Shopping checklist","\u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0645\u0634\u062a\u0631\u064a\u0627\u062a"],"shoppingNote":["Check off what you already have. Open the recipes for amounts and any ingredients not on this list.","\u0639\u0644\u0651\u0645\u064a \u0639\u0644\u0649 \u0627\u0644\u0644\u064a \u0645\u0648\u062c\u0648\u062f \u0639\u0646\u062f\u0643. \u0627\u0641\u062a\u062d\u064a \u0627\u0644\u0648\u0635\u0641\u0627\u062a \u0644\u0644\u0643\u0645\u064a\u0627\u062a \u0648\u0644\u0623\u064a \u0645\u0643\u0648\u0651\u0646 \u0645\u0634 \u0638\u0627\u0647\u0631 \u0628\u0627\u0644\u0642\u0627\u0626\u0645\u0629."],"dayTotals":["Suggested meals total","\u0645\u062c\u0645\u0648\u0639 \u0627\u0644\u0648\u062c\u0628\u0627\u062a \u0627\u0644\u0645\u0642\u062a\u0631\u062d\u0629"],"swap":["Swap meal","\u0628\u062f\u0651\u0644\u064a \u0627\u0644\u0648\u062c\u0628\u0629"],"shoppingEmpty":["Open the recipes for ingredients.","\u0627\u0641\u062a\u062d\u064a \u0627\u0644\u0648\u0635\u0641\u0627\u062a \u0639\u0634\u0627\u0646 \u062a\u0634\u0648\u0641\u064a \u0627\u0644\u0645\u0643\u0648\u0651\u0646\u0627\u062a."],"compare":["What does Plus add?","\u0634\u0648 \u0628\u0632\u064a\u062f \u0637\u0628\u062e\u0629 \u0628\u0644\u0633\u061f"],"tiers":["Free: a one-day sample and manual planning. Plus: up to three dishes a day for the full week.","\u0627\u0644\u0645\u062c\u0627\u0646\u064a: \u0639\u064a\u0646\u0629 \u0644\u064a\u0648\u0645 \u0648\u0627\u062d\u062f \u0648\u0627\u0644\u062a\u062e\u0637\u064a\u0637 \u0627\u0644\u064a\u062f\u0648\u064a. \u0628\u0644\u0633: \u062e\u0637\u0629 \u0623\u0633\u0628\u0648\u0639 \u0643\u0627\u0645\u0644 \u0644\u062d\u062f \u0663 \u0627\u0642\u062a\u0631\u0627\u062d\u0627\u062a \u0628\u0627\u0644\u064a\u0648\u0645."],"memberships":["Tabkha plans","\u0634\u0648\u0641\u064a \u0628\u0627\u0642\u0627\u062a \u0637\u0628\u062e\u0629"]};
    const ar = () => document.documentElement.lang === 'ar';
    const t = key => words[key]?(window.SahteinLang?.uiCopy?.(...words[key])??words[key][ar()?1:0]):key;
    const goals = ['balanced','lose','gain','maintain','bulk'];
    const $ = id => document.getElementById(id);
    const api = window.SahteinApi;
    const preferencesForm = $('weeklyPreferencesForm');
    const plannerForm = $('weeklyAiForm');
    if (!preferencesForm && !plannerForm) return;

    function labelPage() {
        document.querySelectorAll('[data-weekly-copy]').forEach(el => { el.textContent = t(el.dataset.weeklyCopy); });
        if ($('weeklyTestBilling')) $('weeklyTestBilling').textContent = ar() ? 'دفع تجريبي · بدون خصم حقيقي' : 'Test billing · No real charge';
        document.querySelectorAll('[data-weekly-goal]').forEach(select => {
            if (select.options.length === 0) select.replaceChildren(...goals.map(key => new Option(t(key),key)));
            else for (const option of select.options) option.text = t(option.value);
        });
    }
    labelPage();
    window.addEventListener('tabkha:language-ready',labelPage);

    const setupPath = 'planner-setup.html?return=' + encodeURIComponent('meal-planner.html');
    function returnUrl() {
        if (window.TabkhaRoutes) {
            return window.TabkhaRoutes.safeReturn(new URLSearchParams(location.search).get('return'), 'planner', '/');
        }
        const fallback = new URL('../index.html',location.href);
        try {
            const requested = new URL(new URLSearchParams(location.search).get('return') || fallback,location.href);
            const root = new URL('../',location.href);
            const file = requested.pathname.slice(root.pathname.length);
            if (requested.origin !== location.origin || !requested.pathname.startsWith(root.pathname) ||
                !/^(?:index\.html|pages\/[a-z-]+\.html)$/.test(file) ||
                /(?:^|\/)(?:planner-setup|login|admin[\w-]*)\.html$/.test(file)) return fallback.href;
            return requested.href;
        } catch (_) { return fallback.href; }
    }
    function localDate(d) {
        return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
    }
    function formatDate(date) {
        return new Intl.DateTimeFormat(ar()?'ar-JO':'en',{weekday:'long',day:'numeric',month:'short'})
            .format(new Date(date + 'T12:00:00'));
    }
    const el = (tag, text, cls) => {
        const node = document.createElement(tag);
        if (text != null) node.textContent = text;
        if (cls) node.className = cls;
        return node;
    };
    function message(node, text, error = false) {
        node.textContent = text;
        node.dataset.error = String(error);
    }
    function errorText(error, section) {
        if (error.status === 401) return t('signIn');
        if (error.status === 429) return t('quota');
        if (error.status === 403) return t('limited');
        if (error.status === 422 && /allerg/i.test(error.message)) return t('allergyNote');
        if (error.status === 422 && /20 or|age 20/i.test(error.message)) return t('blocked');
        if (error.status === 422 && /published recipes/i.test(error.message)) return t('insufficient');
        if (error.status === 422 && /90 days/i.test(error.message)) return t('range');
        return error.status === 422 && !ar() ? error.message : t('error');
    }
    const request = (path, options) => api.request('/user/weekly-planner' + path, options);

    if (preferencesForm) {
        $('weeklySetupSkip').href = returnUrl();
        const banner = $('weeklySetupStatus'), button = $('weeklySetupSave'), retry = $('weeklySetupRetry');
        const fields = preferencesForm.elements;
        let lookupsReady = false;
        function populateChoices(host, rows, selected) {
            host.replaceChildren(...rows.map(item => {
                const label = el('label',null,'weekly-choice');
                const choice = el('input');
                choice.type='checkbox';
                choice.value=String(item.id);
                choice.checked=selected.map(String).includes(choice.value);
                label.append(choice,el('span',item.name));
                return label;
            }));
        }
        async function setup() {
            retry.hidden = true;
            button.disabled = true;
            message(banner,t('loading'));
            try {
                const data = await request('',{cache:'no-store'});
                const pref = data.preferences;
                fields.goal.value = pref.goal || 'balanced';
                fields.daily_target.value = pref.daily_target ?? '';
                fields.max_minutes.value = pref.max_minutes ?? '';
                fields.adult_confirmed.checked = Boolean(pref.adult_confirmed);
                const catalog = await api.request('/lookups?groups=dietary_preferences,allergies');
                populateChoices($('weeklyDiets'),catalog.dietary_preferences??[],pref.diet_ids??[]);
                populateChoices($('weeklyAllergies'),catalog.allergies??[],pref.allergy_ids??[]);
                lookupsReady = true;
                button.disabled = false;
                message(banner,'');
            } catch (_) {
                message(banner,t('lookupError'),true);
                retry.hidden = false;
            }
        }
        retry.addEventListener('click',setup);
        preferencesForm.addEventListener('submit',async event => {
            event.preventDefault();
            if (!lookupsReady || button.disabled || !preferencesForm.reportValidity()) return;
            const target = fields.daily_target.value === '' ? null : fields.daily_target.valueAsNumber;
            const max = fields.max_minutes.value === '' ? null : fields.max_minutes.valueAsNumber;
            const goal = fields.goal.value, adult = fields.adult_confirmed.checked;
            if (!goals.includes(goal)) return;
            if ((goal !== 'balanced' || target !== null) && !adult) {
                message(banner,t('blocked'),true);
                fields.adult_confirmed.focus();
                return;
            }
            const selected = id => [...$(id).querySelectorAll('input:checked')].map(input=>Number(input.value));
            const diets = selected('weeklyDiets'), allergies = selected('weeklyAllergies');
            button.disabled=true;
            message(banner,t('saving'));
            try {
                await request('/preferences',{method:'PUT',body:{
                    goal,adult_confirmed:adult,daily_target:target,max_minutes:max,diet_ids:diets,allergy_ids:allergies
                }});
                location.assign(returnUrl());
            } catch(error) {
                message(banner,errorText(error,'setup'),true);
                button.disabled=false;
            }
        });
        setup();
    }

    if (plannerForm) {
        const fields = plannerForm.elements, banner = $('weeklyAiStatus'), button = $('weeklyAiGenerate');
        const panel = $('weeklyAiPreview'), daysHost = $('weeklyAiDays'), trial = $('weeklyAiTrial'), retry = $('weeklyAiRetry');
        const pref = $('weeklyAiSettings');
        const tomorrowCap = new Date();
        tomorrowCap.setDate(tomorrowCap.getDate()+90);
        fields.start_date.min = localDate(new Date());
        fields.start_date.max = localDate(tomorrowCap);
        fields.start_date.value = fields.start_date.min;
        pref.href = setupPath;
        let access, settings, current, busy=false;
        let welcome = new URLSearchParams(location.search).get('welcome') === '1';
        const portionRequests = new Set();
        const shoppingChecked = new Set();
        function paintAccess() {
            $('weeklyAiTier').textContent = t(access.tier === 'plus' ? 'plus':'free');
            button.textContent = access.tier === 'plus' ? t('generate') : (ar() ? 'شوفي عيّنة ليوم واحد' : 'See a one-day sample');
            const numbers = new Intl.NumberFormat(ar()?'ar-JO':'en');
            $('weeklyAiQuota').textContent = t('remaining') + ': ' + numbers.format(access.remaining) + ' / ' + numbers.format(access.limit);
            $('weeklyAiEnds').textContent = access.ends_at ? t('trialEnds') + ': ' + formatDate(String(access.ends_at).slice(0,10)) : '';
            trial.hidden = !access.trial_available;
            $('weeklyAiTrialInfo').hidden = !access.trial_available;
            for (const option of fields.meals_per_day.options) option.disabled = Number(option.value)>access.meals_per_day_max;
            if (Number(fields.meals_per_day.value)>access.meals_per_day_max) fields.meals_per_day.value='1';
            button.disabled = busy || access.remaining<1 || Boolean(settings?.allergy_ids?.length);
        }
        async function load() {
            retry.hidden = true;
            button.disabled = true;
            message(banner,t('loading'));
            try {
                const state = await request('',{cache:'no-store'});
                access=state.access;settings=state.preferences;
                fields.goal.value=settings.goal ?? 'balanced';
                paintAccess();
                message(banner,settings.allergy_ids?.length?t('allergyNote'):access.remaining<1?t('quota'):'');
                if (welcome && access.tier==='plus' && !button.disabled) {
                    welcome=false;
                    const url=new URL(location.href);
                    url.searchParams.delete('welcome');
                    history.replaceState(null,'',url);
                    fields.meals_per_day.value=String(access.meals_per_day_max);
                    fields.cuisine.value='all';
                    plannerForm.scrollIntoView({block:'center'});
                    plannerForm.requestSubmit();
                }
            } catch(error) {message(banner,errorText(error),true);retry.hidden=false;}
        }
        retry.addEventListener('click',load);
        trial.addEventListener('click',async () => {
            if (!access?.trial_available || busy) return;
            if (!await window.confirmDialog(t('trialInfo'))) return;
            busy=true;trial.disabled=true;paintAccess();
            try {
                const result = await request('/trial',{method:'POST',body:{confirm_no_charge:true}});
                access=result.access;
                message(banner,t('trialOn'));
            } catch(error) {message(banner,errorText(error),true);}
            finally {busy=false;trial.disabled=false;paintAccess();}
        });
        function render(data, focusKey = '', focusField = 'key') {
            $('weeklyAiSource').textContent=t(data.source==='ai'?'aiSource':'catalogSource');
            const number=new Intl.NumberFormat(ar()?'ar-JO':'en',{maximumFractionDigits:1});
            daysHost.replaceChildren(...data.days.map((day, dayIndex)=>{
                const section=el('section',null,'weekly-day');
                section.append(el('h3',formatDate(day.date)));
                const list=el('ul');
                for(const [mealIndex,meal] of day.meals.entries()){
                    const row=el('li',null,'weekly-result');
                    const link=el('a',meal.title);
                    link.href='recipe-detail.html?id='+encodeURIComponent(meal.recipe_id);
                    row.append(link,el('small',[
                        number.format(meal.servings)+' '+t('serve'),
                        number.format(meal.calories)+' '+t('kcal'),
                        number.format(meal.protein)+' '+t('protein')
                    ].join(' · ')));
                    const portionLabel = el('label', null, 'weekly-field weekly-portion');
                    const portionInput = el('input');
                    portionInput.type = 'number';
                    portionInput.min = '0.25';
                    portionInput.max = '100';
                    portionInput.step = '0.25';
                    portionInput.required = true;
                    portionInput.value = meal.servings;
                    portionInput.dataset.portion = dayIndex + ':' + mealIndex;
                    portionInput.disabled = portionRequests.has(meal);
                    portionLabel.append(el('span', ar() ? 'عدد الحصص' : 'Servings'), portionInput);
                    row.append(portionLabel);
                    portionInput.addEventListener('change', async () => {
                        if (!portionInput.reportValidity()) {
                            portionInput.value = meal.servings;
                            message(banner, ar() ? 'اختاري من ربع حصّة إلى ١٠٠ حصّة، بزيادات ربع حصّة.' : 'Choose 0.25–100 servings in quarter-serving steps.', true);
                            return;
                        }
                        const quantity = portionInput.valueAsNumber;
                        if (quantity === meal.servings) return;
                        portionRequests.add(meal);
                        portionInput.disabled = true;
                        $('weeklyAiApply').disabled = true;
                        message(banner, ar() ? 'جارٍ حساب الحصّة…' : 'Calculating the portion…');
                        try {
                            const { portion } = await api.request(`/recipes/${meal.recipe_id}?portions=${quantity}`);
                            const values = portion.nutrition.portion;
                            if (!Number.isFinite(values.calories) || !Number.isFinite(values.protein)) throw new Error();
                            if (current === data && day.meals[mealIndex] === meal) {
                                Object.assign(meal, { servings: quantity, calories: values.calories, protein: values.protein });
                                message(banner, '');
                            }
                        } catch (_) {
                            if (current === data) message(banner, ar() ? 'تعذّر حساب الحصّة. ضلّت القيمة السابقة.' : 'Could not calculate this portion. The previous portion was kept.', true);
                        } finally {
                            portionRequests.delete(meal);
                            $('weeklyAiApply').disabled = portionRequests.size > 0;
                            if (current === data) render(data, portionInput.dataset.portion, 'portion');
                        }
                    });
                    const alternatives = (data.alternatives || []).filter(candidate =>
                        !day.meals.some(existing=>existing.recipe_id === candidate.recipe_id));
                    if (alternatives.length) {
                        const select = el('select',null,'weekly-swap');
                        select.dataset.key=dayIndex+':'+mealIndex;
                        select.disabled = portionRequests.has(meal);
                        select.setAttribute('aria-label', t('swap')+': '+meal.title);
                        select.add(new Option(t('swap'),''));
                        alternatives.forEach(candidate=>select.add(new Option(candidate.title,String(candidate.recipe_id))));
                        select.addEventListener('change',()=>{
                            const choice=alternatives.find(candidate=>String(candidate.recipe_id)===select.value);
                            if (!choice) return;
                            day.meals[mealIndex]={...choice,scheduled_date:day.date};
                            render(data,select.dataset.key);
                        });
                        row.append(select);
                    }
                    list.append(row);
                }
                const total=key=>day.meals.reduce((sum, meal)=>sum+Number(meal[key]),0);
                section.append(list,el('small',t('dayTotals')+': '+number.format(total('calories'))+' '+t('kcal')+' · '+number.format(total('protein'))+' '+t('protein'),'weekly-day-total'));
                return section;
            }));
            const ingredients=new Map();
            data.days.forEach(day=>day.meals.forEach(meal=>(meal.ingredients || []).forEach(item=>ingredients.set(item.id,item.name))));
            const shopping=$('weeklyShoppingItems');
            shopping.replaceChildren(...[...ingredients].sort((a,b)=>a[1].localeCompare(b[1],ar()?'ar-JO':'en')).map(([id,name])=>{
                const label=el('label',null,'weekly-choice'), check=el('input');
                check.type='checkbox';check.checked=shoppingChecked.has(id);
                check.addEventListener('change',()=>check.checked ? shoppingChecked.add(id):shoppingChecked.delete(id));
                label.append(check,el('span',name));
                return label;
            }));
            if (!ingredients.size) shopping.append(el('p',t('shoppingEmpty'),'weekly-secondary'));
            panel.hidden=false;
            if (focusKey) {
                daysHost.querySelector('[data-'+focusField+'="'+focusKey+'"]')?.focus({preventScroll:true});
            } else {
                $('weeklyAiPreviewHeading').focus({preventScroll:true});
                panel.scrollIntoView({block:'nearest'});
            }
        }
        plannerForm.addEventListener('submit',async event=>{
            event.preventDefault();
            if (!access || busy || button.disabled || !plannerForm.reportValidity()) return;
            const date=fields.start_date.value, count=Number(fields.meals_per_day.value), goal=fields.goal.value, cuisine=fields.cuisine.value;
            if (!goals.includes(goal) || !['levantine','all'].includes(cuisine)) return;
            if (date<fields.start_date.min || date>fields.start_date.max) {message(banner,t('range'),true);return;}
            if (!Number.isInteger(count) || count<1 || count>access.meals_per_day_max) {message(banner,t('limited'),true);return;}
            if (goal!=='balanced' && !settings.adult_confirmed) {message(banner,t('blocked'),true);pref.focus();return;}
            busy=true;current=null;panel.hidden=true;paintAccess();message(banner,t('waiting'));
            try {
                current=await request('/preview?locale='+(ar()?'ar':'en'),{method:'POST',body:{start_date:date,meals_per_day:count,goal,cuisine}});
                access=current.access;
                message(banner,'');
                shoppingChecked.clear();
                render(current);
            } catch(error) {
                message(banner,errorText(error),true);
                if (error.status===429) access.remaining=0;
            } finally {busy=false;paintAccess();}
        });
        $('weeklyAiApply').addEventListener('click',async ()=>{
            if(!current || portionRequests.size || !window.TabkhaApplyWeeklyDraft) return;
            const success=await window.TabkhaApplyWeeklyDraft({
                title:t('draftName'),confirmText:t('replace'),start:current.start_date,end:current.end_date,
                meals:current.days.flatMap(day=>day.meals)
            });
            if(success){message($('mealPlannerMessage'),t('done'));panel.hidden=true;current=null;}
        });
        window.addEventListener('tabkha:language-ready', () => {
            if (access) paintAccess();
            if (settings?.allergy_ids?.length) message(banner,t('allergyNote'));
            if (current) render(current, 'keep');
        });
        load();
    }
})();
