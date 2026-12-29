// More goal templates for the setup page. Plain data, no integrations needed.
// g(id, group, name, look, accent, days, description, cards). days = challenge length; 0 with weeks = a dated goal.
(function(){
const R=(l,a)=>({t:'stickers',label:l,items:a});
const L=(l,a)=>({t:'list',label:l,items:a.map(x=>({text:x,due:'',done:false}))});
const Q=(cat)=>({t:'quote',tone:'',sport:'any',cat:cat||''});
const S=(l)=>({t:'since',label:l,date:''});
const G=[];
const g=(id,group,name,look,accent,days,desc,cards,weeks)=>G.push({id,group,name,look,accent,days:days||0,weeks:weeks||0,desc,cards});
// Gym and strength
g('plank30','Gym','30 Day Plank','grid','green',30,'30 days on the grid. Add a little time each day.',[R('Daily',['Plank, add 5 s','Stretch 5 min']),Q('lift')]);
g('push100','Gym','100 Push-ups','count','red',60,'Work up to 100 in a row. Count down in red, with a to do list for your sessions.',[R('Sessions',['3 sets today','Log the max set']),Q('lift')]);
g('pullup','Gym','First Pull-up','board','green',56,'Eight weeks of negatives, rows and hangs.',[R('Daily',['Dead hang','Negatives','Rows']),Q('lift')]);
g('bench100','Gym','Bench 100 kg','grid','blue',112,'A dated lift goal with a to do list of milestone weights.',[L('Milestones',['Bench 60 kg','Bench 70 kg','Bench 80 kg','Bench 90 kg','Bench 100 kg']),Q('lift')]);
g('squat120','Gym','Squat 120 kg','stride','red',112,'Milestone weights and one rule: warm up properly.',[L('Milestones',['Squat 80 kg','Squat 90 kg','Squat 100 kg','Squat 110 kg','Squat 120 kg']),Q('lift')]);
g('dead150','Gym','Deadlift 150 kg','board','red',140,'Pull heavy, stay safe, log every top set.',[L('Milestones',['Deadlift 100 kg','Deadlift 120 kg','Deadlift 140 kg','Deadlift 150 kg']),Q('lift')]);
g('shred12','Gym','12 Week Shred','count','amber',84,'Twelve weeks, daily rules, one clean grid.',[R('Daily rules',['Train','10k steps','Protein goal','8 h sleep']),Q('lift')]);
g('bulk16','Gym','16 Week Bulk','grid','blue',112,'Eat, lift, sleep. Rules to keep each day.',[R('Daily rules',['Hit calories','Lift','8 h sleep']),Q('lift')]);
g('steps10k','Gym','10K Steps Daily','grid','green',30,'Thirty days of walking to 10,000.',[R('Daily',['10,000 steps','Walk after a meal']),Q('ride')]);
g('mobility','Gym','Mobility Month','dots','violet',30,'Ten minutes of stretching, every day.',[R('Daily',['10 min mobility','Hips','Shoulders']),Q('health')]);
// Running and endurance, no integration needed
g('c25k','Endurance','Couch to 5K','grid','green',63,'Nine weeks, three runs a week.',[R('This week',['Run 1','Run 2','Run 3']),Q('run')]);
g('sub50','Endurance','Sub-50 10K','stride','red',84,'A dated race goal with a simple weekly checklist.',[R('Weekly',['Easy run','Intervals','Long run']),Q('run')]);
g('sub2','Endurance','Sub-2 Half','count','red',112,'Sixteen weeks to a sub-2 half marathon.',[R('Weekly',['Easy run','Tempo','Long run','Strength']),Q('run')]);
g('marathon','Endurance','Marathon Finish','grid','green',0,'Race day countdown with a to do list plan. Set your date.',[R('Weekly',['Easy run','Workout','Long run','Rest']),Q('run')],24);
g('ultra','Endurance','Ultra Training','board','amber',0,'Back-to-back long days. Set your race date.',[R('Weekly',['Long run','Back-to-back','Hike','Strength']),Q('ride')],30);
g('century','Endurance','First Century Ride','stride','blue',84,'One hundred kilometres on the bike.',[R('Weekly',['Easy spin','Hills','Long ride']),Q('ride')]);
g('swim','Endurance','Swim 1 km','dots','blue',56,'From laps to a full kilometre.',[R('Weekly',['Drill set','Easy swim','Long swim']),Q('ride')]);
g('tri','Endurance','First Triathlon','board','red',0,'Swim, ride, run. Set the race date.',[R('Weekly',['Swim','Ride','Run','Brick']),Q('ride')],16);
g('trek','Endurance','Trek Prep','grid','amber',60,'Build the legs for your trek.',[R('Weekly',['Stair climb','Long walk','Pack carry']),Q('ride')]);
g('yoga','Endurance','Yoga Every Day','dots','violet',40,'Forty days on the mat.',[R('Daily',['Sun salutations','Breath work']),Q('health')]);
// Habits
g('h21','Habits','21 Day Habit','grid','green',21,'Three weeks of one small habit. Rename it to yours.',[R('Today',['The one habit']),Q('habit')]);
g('h30','Habits','30 Day Challenge','count','green',30,'A month, one grid, your own rules.',[R('Daily rules',['Rule one','Rule two']),Q('habit')]);
g('h66','Habits','66 Day Habit','board','blue',66,'Long enough for it to stick.',[R('Today',['The habit']),Q('habit')]);
g('code100','Habits','100 Days of Code','grid','blue',100,'Code something every day.',[R('Daily',['Code 1 h','Commit','Notes']),Q('study')]);
g('nosugar','Habits','No Sugar','count','red',30,'Thirty days without added sugar.',[R('Daily',['No sugar','Read labels']),Q('health')]);
g('dry','Habits','Dry Spell','grid','violet',60,'Sixty days without alcohol.',[R('Daily',['Alcohol free','Water first']),Q('health')]);
g('cold','Habits','Cold Showers','dots','blue',30,'Thirty days of ending the shower cold.',[R('Daily',['60 s cold']),Q('habit')]);
g('meditate','Habits','Meditate Daily','dots','violet',40,'Ten minutes every day for forty days.',[R('Daily',['10 min sit']),Q('habit')]);
g('wake5','Habits','Wake at 5','stride','amber',30,'Same wake time for thirty days.',[R('Daily',['Up at 5','No phone first hour']),Q('habit')]);
g('journal','Habits','Journal Daily','grid','amber',100,'A hundred days of three lines a day.',[R('Daily',['Write 3 lines']),Q('create')]);
g('phone','Habits','Phone Detox','board','red',30,'Thirty days with the phone out of the bedroom.',[R('Daily',['Phone out of bedroom','Screen time under 2 h']),Q('habit')]);
g('read20','Habits','Read 20 Books','count','green',365,'A year, twenty books. A to do list for each one.',[L('This year',['Book 1','Book 2','Book 3','Book 4','Book 5']),Q('study')]);
// Study
g('exam','Study','Exam Countdown','count','red',0,'Count down to the exam day. Set the date.',[R('Daily',['Study block 1','Study block 2','Revise yesterday']),Q('study')],12);
g('boards','Study','Board Exams','grid','blue',0,'Countdown with a daily study checklist. Set the date.',[R('Daily',['Syllabus','Practice paper','Revision']),Q('study')],16);
g('upsc','Study','UPSC Prep','board','amber',365,'A long year, one grid, a daily routine.',[R('Daily',['Newspaper','Notes','Answer writing','Revision']),Q('study')]);
g('gate','Study','GATE Prep','stride','blue',0,'Count down to GATE. Set the exam date.',[R('Daily',['Topic study','Practice set','Revise']),Q('study')],20);
g('study100','Study','100 Days of Study','grid','green',100,'A hundred days, two focused blocks a day.',[R('Daily',['Block one','Block two']),Q('study')]);
g('lang','Study','Learn a Language','dots','violet',100,'Daily words, listening and speaking.',[R('Daily',['20 words','Listen 15 min','Speak 5 min']),Q('study')]);
g('thesis','Study','Thesis Draft','board','amber',0,'Count down to the submission. Set the date.',[R('Daily',['Write 500 words','Read one paper']),Q('create')],12);
// Money
g('save1l','Money','Save 1 Lakh','grid','green',0,'A dated savings goal with checkpoints. Set your date.',[L('Checkpoints',['25,000','50,000','75,000','1,00,000']),Q('money')],26);
g('nospend','Money','No Spend Month','count','amber',30,'Thirty days of only the essentials.',[R('Daily',['No extras','Log spending']),Q('money')]);
g('debt','Money','Debt Free','board','red',0,'Count down to the last payment. Set the date.',[L('Debts',['Card 1','Card 2','Loan']),Q('money')],52);
g('emergency','Money','Emergency Fund','stride','green',0,'Three months of costs, set aside. Set the date.',[L('Steps',['1 month saved','2 months saved','3 months saved']),Q('money')],40);
g('save52','Money','52 Week Savings','grid','blue',365,'Save a little more each week for a year.',[R('Weekly',['Move this week\'s amount']),Q('money')]);
g('sip','Money','Invest Every Month','dots','green',365,'A year of monthly investing.',[R('Monthly',['Invest','Review spending']),Q('money')]);
// Creative
g('words50k','Create','Write 50,000 Words','count','blue',30,'A month, a thousand-odd words a day.',[R('Daily',['Write 1,700 words']),Q('create')]);
g('sketch30','Create','Daily Sketch','grid','amber',30,'One sketch a day for a month.',[R('Daily',['One sketch']),Q('create')]);
g('guitar','Create','Learn Guitar','dots','red',90,'Ninety days of practice.',[R('Daily',['Chords 10 min','One song section']),Q('create')]);
g('ship60','Create','Ship a Side Project','board','green',60,'Sixty days to something you can show.',[L('Milestones',['Plan','Prototype','First users','Launch']),Q('create')]);
g('blog100','Create','Post for 100 Days','grid','violet',100,'Publish something small every day.',[R('Daily',['Post one thing']),Q('create')]);
// Health
g('sleep8','Health','Sleep 8 Hours','dots','violet',30,'A month of a steady bedtime.',[R('Daily',['In bed by 10:30','Screens off']),Q('health')]);
g('lose5','Health','Lose 5 kg','grid','green',0,'A dated weight goal with daily rules. Set your date.',[R('Daily rules',['Protein goal','10k steps','Water','Sleep']),Q('health')],12);
g('lose10','Health','Lose 10 kg','board','amber',0,'A longer dated weight goal. Set your date.',[R('Daily rules',['Calories','Train','Steps','Sleep']),Q('health')],26);
g('water3','Health','Drink 3 L Water','count','blue',30,'A month of staying hydrated.',[R('Daily',['3 L water']),Q('health')]);
g('walk10','Health','10 Minute Walk','grid','green',30,'The smallest daily habit that works.',[R('Daily',['10 min walk']),Q('health')]);
// Life
g('dryjan','Life','Dry January','grid','violet',31,'Thirty-one days.',[R('Daily',['No alcohol']),Q('health')]);
g('quit','Life','Quit Smoking','grid','green',90,'Days since your last one.',[S('DAYS SMOKE FREE'),Q('health')]);
g('wedding','Life','Wedding Countdown','count','amber',0,'Count down to the day. Set the date.',[L('To do',['Venue','Invites','Outfits','Photographer']),Q('')],40);
g('trip','Life','Trip Countdown','dots','blue',0,'Count down to the trip. Set the date.',[L('Before you go',['Tickets','Stay','Packing']),Q('')],12);
g('newjob','Life','New Job Prep','board','green',30,'Thirty days of getting ready.',[L('Prep',['Update CV','Apply','Practice interviews','Follow up']),Q('study')]);
window.GOALS=G;
})();
