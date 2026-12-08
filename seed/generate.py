#!/usr/bin/env python3
"""Fixture generator for the public demo: a fully fictional "Example Family".
Deterministic (seeded) so every nightly reset restores the same sample world.
Writes site/data/fixtures.json. No real people, places, hosts or accounts."""
import json, random, datetime as dt, pathlib
R = random.Random(20261207)
BASE = dt.datetime(2026, 12, 1, 9, 0)
def ts(days_back=0, hours=0): return (BASE - dt.timedelta(days=days_back, hours=hours)).isoformat(timespec="minutes")

members = [
  {"id":"m1","name":"Robin Example","role":"admin","initials":"RE","color":"#e07a5f","groups":["Household","Builders"]},
  {"id":"m2","name":"Casey Example","role":"member","initials":"CE","color":"#3d85c6","groups":["Household","Kitchen crew"]},
  {"id":"m3","name":"Jamie Example","role":"member","initials":"JE","color":"#81b29a","groups":["Household","Gamers"]},
  {"id":"m4","name":"Taylor Sample","role":"member","initials":"TS","color":"#f2cc8f","groups":["Household"]},
  {"id":"m5","name":"Quinn Demo","role":"guest","initials":"QD","color":"#9b72cf","groups":["Extended family"]},
]
pets = [{"name":"Pepper","kind":"cat","note":"Orange tabby, supervises the kitchen"}]

# ---------- recipes ----------
proteins = ["Chicken","Salmon","Beef","Pork","Tofu","Turkey","Halibut","Shrimp","Black bean","Chickpea","Lentil","Moose sausage"]
styles = [("Skillet","skillet"),("Sheet-pan","oven"),("Slow-cooker","slow cooker"),("Tacos","griddle"),("Curry","pot"),("Stir-fry","wok"),("Chili","pot"),("Casserole","oven"),("Soup","pot"),("Grain bowl","stovetop"),("Pasta","pot"),("Chowder","pot")]
pantry = {"onion":("1","each"),"garlic":("3","cloves"),"olive oil":("2","tbsp"),"salt":("1","tsp"),"black pepper":("1/2","tsp"),"rice":("2","cups"),"potatoes":("1.5","lb"),"carrots":("3","each"),"bell pepper":("2","each"),"diced tomatoes":("1","can"),"broth":("4","cups"),"cumin":("2","tsp"),"chili powder":("1","tbsp"),"soy sauce":("3","tbsp"),"ginger":("1","tbsp"),"coconut milk":("1","can"),"pasta":("1","lb"),"parmesan":("1/2","cup"),"cream":("1","cup"),"lime":("2","each"),"cilantro":("1/4","cup"),"tortillas":("8","each"),"cheddar":("1","cup"),"spinach":("4","cups"),"corn":("1","cup"),"butter":("2","tbsp")}
cuisines = ["Weeknight","Comfort","Tex-Mex","Asian-inspired","Alaskan","Mediterranean","Family classic"]
recipes = []
seen=set()
for i in range(64):
    while True:
        p = R.choice(proteins); s,tool = R.choice(styles); name = f"{p} {s}"
        if name not in seen: seen.add(name); break
    ings = [{"name": p.lower() if p not in ("Black bean","Chickpea","Lentil") else p.lower()+"s", "qty": R.choice(["1","1.5","2"]), "unit": "lb" if p not in ("Black bean","Chickpea","Lentil") else "cans"}]
    for k in R.sample(sorted(pantry), R.randint(5,9)):
        q,u = pantry[k]; ings.append({"name":k,"qty":q,"unit":u})
    steps = [f"Prep: chop the vegetables and measure everything out.",
             f"Heat the {tool} and brown the {p.lower()} in batches.",
             "Add aromatics and spices; cook until fragrant, about 1 minute.",
             "Add the remaining ingredients and simmer until done.",
             "Taste, adjust seasoning, and serve."]
    recipes.append({"id":f"r{i+1}","name":name,"cuisine":R.choice(cuisines),"category":R.choices(["Dinner","Lunch","Breakfast","Dessert","Side","Appetizer","Drink","Other"],weights=[50,14,8,8,8,6,3,3])[0],"servings":R.choice([2,4,4,6,8]),
      "prep":R.choice([10,15,20,25]),"cook":R.choice([15,20,30,45,60,240]),"ingredients":ings,"steps":steps,
      "rating":round(R.uniform(3.2,5.0),1),"ratings":R.randint(1,9),"featured":i<6,"favorite":R.random()<0.25,
      "tags":R.sample(["quick","freezer-friendly","kid-approved","spicy","one-pot","make-ahead","high-protein","budget"],2),
      "addedBy":R.choice(members[:4])["id"],"added":ts(R.randint(5,300)),
      "comments":[{"by":R.choice(members)["id"],"at":ts(R.randint(0,60)),"text":R.choice(["Made this twice this month, so good.","Halved the chili powder for the kids.","Great with leftover rice.","Next time: double batch for the freezer.","Added extra garlic, no regrets."])} for _ in range(R.randint(0,3))],
      "cookLog":[{"by":R.choice(members)["id"],"at":ts(R.randint(0,120))} for _ in range(R.randint(0,6))]})

mealplan = [{"day":d,"recipeId":R.choice(recipes)["id"]} for d in ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"]]

# ---------- receipts (Receipt Rumble) ----------
stores = {"Northstar Grocery":["Milk","Eggs (dozen)","Bread","Bananas","Apples","Chicken thighs","Ground beef","Rice 10 lb","Coffee","Yogurt","Cheddar","Spinach","Tortillas","Pasta","Butter","Salmon fillet","Frozen berries","Oatmeal"],
          "Summit Hardware":["Furnace filter","Light bulbs (4)","Snow shovel","Ice melt 20 lb","Duct tape","Extension cord","Batteries AA (12)","Door weatherstrip"],
          "Glacier Fuel & Go":["Gasoline","Windshield fluid","Coffee","Snacks"],
          "Harbor Market":["Halibut","Shrimp","Lemons","Fresh herbs","Sourdough","Olive oil"],
          "Big Box Warehouse":["Paper towels","Dish soap","Laundry detergent","Cat food 16 lb","Trash bags","Toilet paper","Coffee 3 lb","Olive oil 2 L"]}
receipts=[]
for i in range(150):
    st = R.choice(list(stores)); n = R.randint(2,9) if st!="Glacier Fuel & Go" else R.randint(1,3)
    items=[]
    for it in R.sample(stores[st], min(n,len(stores[st]))):
        price = round(R.uniform(1.5, 24.0) if it!="Gasoline" else R.uniform(35,80),2); qty = 1 if R.random()<0.8 else 2
        claim = R.choice(["shared","shared","shared","m1","m2","m3","m4"])
        items.append({"name":it,"qty":qty,"price":price,"claim":claim})
    sub = round(sum(x["price"]*x["qty"] for x in items),2)
    paidBy = R.choice(members[:4])["id"]; d = R.randint(0,180)
    receipts.append({"id":f"rc{i+1}","store":st,"date":ts(d)[:10],"paidBy":paidBy,"items":items,"subtotal":sub,
      "tax":0.0,"total":sub,"status":"settled" if d>30 else R.choice(["open","open","in review","settled"]),
      "image":None,"note":R.choice(["","","Weekly run","Stocking up before the storm","Party supplies"])})

bills = [{"id":f"b{i}","utility":u,"month":m,"amount":a,"due":d,"status":s} for i,(u,m,a,d,s) in enumerate([
  ("Example Electric Co-op","Nov 2026",212.40,"2026-12-15","due"),("Example Electric Co-op","Oct 2026",168.02,"2026-11-15","paid"),
  ("Valley Natural Gas","Nov 2026",241.77,"2026-12-18","due"),("Valley Natural Gas","Oct 2026",139.10,"2026-11-18","paid"),
  ("Town Water & Sewer","Q4 2026",96.00,"2026-12-31","due"),("Trash & Recycling","Dec 2026",48.50,"2026-12-10","due")])]
pantry_items = [{"name":n,"qty":q,"low":l} for n,q,l in [("Rice","6 lb",False),("Flour","2 lb",True),("Coffee","1 bag",True),("Olive oil","1 bottle",False),("Canned tomatoes","5 cans",False),("Cat food","3 lb",True),("Pasta","4 boxes",False),("Eggs","4",True),("Butter","3 sticks",False)]]
vehicles = [{"name":"Blue hatchback","driver":"m2","odometer":48210,"next":"Oil change at 50,000","tires":"Winter (studless)"},
            {"name":"Silver pickup","driver":"m1","odometer":91877,"next":"Battery check before January","tires":"Winter (studded)"},
            {"name":"Red crossover","driver":"m3","odometer":23006,"next":"Tire rotation","tires":"All-season"}]

# ---------- Control Center ----------
stages = ["Planning in progress","Planning locked","Approved","Build","Test","Test verification","Ready","Prod"]
project_names = [("Kitchen suite","Recipes, meal builder and shopping list"),("Household dashboard","Weather, tiles and wall display"),("Receipt Rumble","Receipt capture and splitting"),
  ("Control Center","Project board and build ledger"),("Ops Deck","Live deck for builders"),("Career Scout","Resume to job fit"),("Games hub","Family game launcher"),
  ("Members and access","Roles, groups and sign-in"),("Money tools","Watchlists and planners"),("Ideas and feedback","Suggestions and bug reports"),
  ("Mobile polish","Phone layouts and touch targets"),("Backups and cleanup","Nightly safety nets"),("Alerts","Push and email alerts"),("Wiki","Workflow docs")]
projects=[{"id":i+1,"name":n,"summary":d,"owner":R.choice(["Robin Example","Builder bot","Casey Example"]),"pinned":i<3} for i,(n,d) in enumerate(project_names)]
feat_words = ["weather card","shopping list export","recipe scaling","receipt photo intake","split calculator","pantry low-stock alerts","meal plan drag and drop","sun arc banner","build log viewer","stage gate checklist","nightly backup report","push alerts","dark mode polish","offline shopping list","member access groups","feedback voice notes","cook mode timers","vehicle reminders","bill due reminders","wiki search","wall display view","flaky test tracker","deploy rollback button","build heatmap","recipe import from link","rating widget","settings sync","snow day banner","accessibility pass","mobile nav refresh","seed data generator","error page cleanup","forecast popup","featured recipe rotation","claim by item","review queue","settle up summary","stage evidence check","text size menu","activity strip"]
cc_items=[]
stage_w=[6,5,7,9,8,6,5,40]
for i in range(120):
    pr = projects[i % len(projects)]
    stg = R.choices(stages, weights=stage_w)[0]
    days_old = R.randint(0,40) if pr["id"] not in (5,11) else R.randint(9,16)
    cc_items.append({"id":100+i,"project":pr["id"],"title":R.choice(feat_words).capitalize(),"stage":stg,"priority":R.choice([1,2,2,3,3,3,4,5]),
      "owner":pr["owner"],"updated":ts(days_old),"yourCall": (stg in ("Test verification","Ready") and R.random()<0.5),
      "checklist":[{"text":t,"done":(stages.index(stg)>j)} for j,t in enumerate(["Plan written","Plan locked","Design approved","Built on build host","Passed TEST walk","Walk verified","Approved for prod","Promoted to prod"])][:8],
      "notes":R.choice(["","Waiting on design sign-off.","Builder bot picked this up overnight.","Needs a TEST walk at phone width.","Shipped behind a flag first."])})
for it in cc_items: it["title"]=f"{projects[it['project']-1]['name']}: {it['title']}"
builds=[]
for i in range(400):
    it = R.choice(cc_items); status = R.choices(["passed","failed","cancelled"],weights=[82,14,4])[0]
    if i < 3: status = "running"
    start = BASE - dt.timedelta(minutes=(R.randint(2,40) if i < 3 else R.randint(60,60*24*60))); dur = R.randint(40, 900)
    phases = ["checkout","install","typecheck","build","unit tests","TEST walk","package"]
    events=[]; t=start
    for pi,ph in enumerate(phases):
        if status=="running" and pi>=3+i%3: break
        t += dt.timedelta(seconds=R.randint(5, max(6,dur//len(phases))))
        events.append({"at":t.isoformat(timespec="seconds"),"phase":ph,"level":"info","msg":f"{ph} ok"})
        if status=="failed" and ph=="unit tests" and R.random()<0.6:
            events.append({"at":t.isoformat(timespec="seconds"),"phase":ph,"level":"error","msg":"2 tests failed: expected 4 servings, got 3"}); break
    builds.append({"id":5000+i,"item":it["id"],"title":it["title"],"status":status,"host":R.choice(["build-host-a","build-host-a","build-host-b"]),
      "builder":R.choice(["Builder bot","Builder bot","Robin Example"]),"started":start.isoformat(timespec="minutes"),"seconds":dur,"commit":"%07x"%R.getrandbits(28),"events":events})
builds.sort(key=lambda b:(b["status"]!="running", [-ord(c) for c in b["started"]]))
wiki = [{"slug":"lifecycle","title":"Item lifecycle","body":"Every item walks eight stages: Idea, Planning, Design, Build, TEST, Review, Prod, Done. A stage only flips when its evidence exists (a plan, an approved design, a passing build log, a TEST walk with screenshots)."},
        {"slug":"builds","title":"How builds run","body":"A builder bot takes a planned item, compiles it on a dedicated build host, runs unit tests and a browser walk, and writes every phase to the build ledger. Status comes from the log and the build ID, never from a heartbeat."},
        {"slug":"deploys","title":"Promotion and rollback","body":"Dev passes promote to TEST automatically with a backup of what they replace. Production needs an explicit human go, and every deploy keeps a one-step rollback."},
        {"slug":"backups","title":"Backups","body":"Nightly backups run before any risky change, and a cleanup job removes old build output once production is verified."}]

# ---------- Ops Deck ----------
services = [{"name":n,"host":h,"status":s,"cpu":c,"mem":m,"uptime":u} for n,h,s,c,m,u in [
  ("web (prod)","app-server","healthy",23,61,"14d 6h"),("web (test)","app-server","healthy",4,22,"2d 1h"),("database","db-server","healthy",11,48,"41d 2h"),
  ("build runner","build-host-a","busy",78,66,"3d 9h"),("build runner","build-host-b","idle",2,18,"9d 4h"),("backup job","app-server","healthy",0,3,"cron"),
  ("push alerts","app-server","healthy",1,9,"14d 6h"),("weather cache","app-server","degraded",0,4,"stale 21m")]]
cron = [{"name":n,"schedule":s,"last":l,"result":r} for n,s,l,r in [("Nightly backup","02:00 daily","2026-12-01 02:00","ok"),("Demo data reset","03:00 daily","2026-12-01 03:00","ok"),("Build output cleanup","04:15 daily","2026-12-01 04:15","ok"),("Weather refresh","every 15 min","2026-12-01 08:45","ok"),("Disk report","Mon 06:00","2026-11-30 06:00","warn: 71% used")]]
alerts = [{"at":ts(0,R.randint(1,48)),"level":l,"text":t} for l,t in [("warn","Weather cache older than 20 minutes"),("info","Build 5000 passed on build-host-a"),("error","Build failed: unit tests (recipe scaling)"),("info","Nightly backup verified (restore test ok)"),("warn","Disk 71% on db-server")]]
cpu_series = [R.randint(5,90) for _ in range(48)]

# ---------- other apps ----------
ideas = [{"id":f"i{i}","title":t,"by":R.choice(members)["id"],"votes":R.randint(0,7),"status":R.choice(["new","planned","shipped"]),"at":ts(R.randint(0,100))} for i,t in enumerate(["Chore wheel on the dashboard","Birthday countdown card","Snow-day pancake recipe of the week","Board game night tracker","Garden planting calendar","Grocery price history chart","Shared photo frame mode","Packing list templates","Library due-date reminders","Family trivia game"])]
feedback = [{"id":f"f{i}","title":t,"by":R.choice(members)["id"],"status":R.choice(["open","fixed","won't fix","open"]),"at":ts(R.randint(0,60)),"page":p,"comments":[]} for i,(t,p) in enumerate([("Shopping list checkbox too small on phone","/shopping"),("Weather card shows yesterday's high","/"),("Can't scale recipe to 3 servings","/recipes"),("Receipt split rounding off by a cent","/receipts"),("Dark mode text hard to read in Ops Deck","/ops"),("Add a print button to recipes","/recipes")])]
watch = [{"sym":s,"name":n,"price":p,"chg":c} for s,n,p,c in [("ACME","Acme Robotics (sample)",412.18,2.4),("GLCR","Glacier Energy (sample)",88.02,-1.1),("NRTH","Northwind Rail (sample)",143.55,0.6),("ORBT","Orbit Launch (sample)",61.90,4.8),("PNTR","Pantry Foods (sample)",27.40,-0.3)]]
jobs = [{"id":f"j{i}","title":t,"company":c,"location":l,"skills":s} for i,(t,c,l,s) in enumerate([
  ("Senior Controls Engineer","Example Utilities","Remote (US)",["SCADA","Python","power systems"]),
  ("Automation Lead","Northwind Rail","Hybrid",["automation","team lead","Python"]),
  ("Product Engineer, AI tools","Orbit Labs","Remote",["TypeScript","LLM apps","Postgres"]),
  ("Data Platform Engineer","Glacier Energy","Onsite",["Postgres","ETL","cloud"]),
  ("Engineering Manager","Acme Robotics","Remote (US)",["management","robotics","hiring"]),
  ("Technical Program Manager","Pantry Foods","Hybrid",["programs","stakeholders","agile"])])]
resume = {"name":"Casey Example","summary":"Engineer with 12 years in utility automation, Python and team leadership.","skills":["Python","SCADA","power systems","team lead","Postgres","automation"]}
console_games = [{"title":t,"system":s,"condition":c,"boxed":b} for t,s,c,b in [("Space Racer 64","N64","Good",False),("Kart Rivals","SNES","Very good",True),("Dungeon Quest II","NES","Fair",False),("Sky Pirates","GameCube","Like new",True),("Puzzle Tower","Game Boy","Good",False),("Rally Legends","PS2","Good",True),("Moon Base Alpha","Dreamcast","Very good",True),("Hero of Time-ish","N64","Good",False)]]
magic_cards = [{"name":n,"set":s,"qty":q,"value":v} for n,s,q,v in [("Lightning Sample","Demo Core",4,1.20),("Forest Spirit","Demo Core",2,0.35),("Glacier Wurm","Frost Expansion",1,6.50),("Counter Example","Demo Core",3,2.10),("Island Placeholder","Basic",20,0.05)]]

out = {"version":"2026-12-07.2","household":{"name":"Example Crew","family":"The Example Family","place":"Aurora Ridge, AK (sample)","tz":"America/Anchorage"},
  "members":members,"pets":pets,"recipes":recipes,"mealplan":mealplan,"receipts":receipts,"bills":bills,"pantry":pantry_items,"vehicles":vehicles,
  "stages":stages,"ccProjects":projects,"ccItems":cc_items,"builds":builds,"wiki":wiki,"services":services,"cron":cron,"alerts":alerts,"cpu":cpu_series,
  "ideas":ideas,"feedback":feedback,"watch":watch,"jobs":jobs,"resume":resume,"consoleGames":console_games,"magicCards":magic_cards}
p = pathlib.Path(__file__).resolve().parent.parent/"site"/"data"/"fixtures.json"
p.write_text(json.dumps(out, separators=(",",":")))
print("wrote", p, p.stat().st_size, "bytes;", {k:len(v) for k,v in out.items() if isinstance(v,list)})
