/* ND ICT HUB - Bilingual (English & Sinhala) Dictionary + Sky Visuals + Starter Labs */
(function (global) {
  var TRANSLATIONS = {
    en: {
      brandName: "ND ICT HUB",
      brandSub: "Practical Coding Studio",
      welcomeBadge: "Practical ICT Learning",
      welcomeSubtitle: "Practice Python, HTML, CSS, PHP, Pascal and SQL on your phone.",
      welcomeLoading: "Initializing Coding Labs...",
      onboardHeading: "Welcome to ND ICT HUB",
      onboardDesc: "Enter your username below to personalize your practical coding workspace and continue.",
      usernameLabel: "Your Username (Required)",
      usernamePlaceholder: "e.g. Kasun Perera",
      usernameError: "Please enter a valid username before entering the app.",
      enterAppBtn: "Enter ND ICT HUB",
      greetingMorning: "Good Morning",
      greetingAfternoon: "Good Afternoon",
      greetingEvening: "Good Evening",
      greetingNight: "Good Night",
      timeLabelMorning: "Morning Session",
      timeLabelAfternoon: "Afternoon Session",
      timeLabelEvening: "Evening Session",
      timeLabelNight: "Night Study Mode",
      greetingSubMorning: "Fresh mind, clean code! Start your morning ICT practicals.",
      greetingSubAfternoon: "Keep building! Test your algorithms and web layouts.",
      greetingSubEvening: "Great time to practice logic, scripts, and styling.",
      greetingSubNight: "Quiet night coding mode active. Happy learning!",
      labsSectionTitle: "Practical Coding Labs",
      labsSectionBadge: "6 Offline Labs",
      tipText: "All six labs work offline. Your code is saved on this device.",
      backHome: "Home",
      runCode: "Run",
      clearCode: "Clear",
      resetCode: "Reset",
      outputTitleConsole: "Execution Result",
      outputTitlePreview: "Live Browser Preview",
      running: "Running…", ready: "Ready", failed: "Error", emptyResult: "Program finished with no output.",
      timeout: "Execution timed out. Check your loops and try again.",
      runnerError: "Could not start the offline runner. Check Android System WebView and retry.",
      saveError: "Could not save changes. Copy your work before leaving.",
      readyOutput: "Tap 'Run' to execute your code and view the result here.",
      executedIn: "Executed in {ms} ms",
      renderedLive: "Rendered live",
      inputTitle: "Program Input Required",
      inputSubmit: "Submit",
      inputCancel: "Cancel",
      editNameTitle: "Update Username",
      editNameDesc: "Change the name displayed in your personalized greeting.",
      saveNameBtn: "Save Name",
      cancelBtn: "Cancel",
      dockHome: "Home",
      sqlOutput: "Query results",
      sqlSeed: "Sample tables",
      sqlSchema: "View columns",
      sqlFresh: "Each run starts with a fresh database. Your SQL code is saved.",
      sqlEmpty: "Enter a SQL statement, then tap Run.",
      sqlLimit: "Use at most 64 statements, 12 result tables and 32 columns per table.",
      sqlSize: "Use a shorter script (up to 65,536 characters) without null characters.",
      sqlUnavailable: "SQLite could not start. Update Android System WebView and try again.",
      sqlSummary: "Statements: {n}  ·  Rows changed: {c}",
      sqlRows: "Rows: {n}",
      sqlCapped: "Results shortened. Use LIMIT or select fewer columns.",
      sqlReady: "Tap Run to see the rows returned by your query.",
      credits: "Logos and credits",
      labs: {
        sql: { title: "SQL Lab", tag: "SQLite", desc: "Query student marks, join tables and build your own SQLite database." },
        python: {
          title: "Python Lab",
          tag: "Python 3",
          desc: "Variables, loops, functions, lists & practical ICT scripts with console output."
        },
        html: {
          title: "HTML Lab",
          tag: "HTML5",
          desc: "Write semantic HTML elements, tables & forms with instant live preview."
        },
        css: {
          title: "CSS Lab",
          tag: "CSS3",
          desc: "Design modern glassmorphism cards, flexbox layouts & animations live."
        },
        php: {
          title: "PHP Lab",
          tag: "PHP 8",
          desc: "Practice server-side variables, arrays, loops & HTML generation."
        },
        pascal: {
          title: "Pascal Lab",
          tag: "O/L & A/L",
          desc: "Write & run Free Pascal programs, procedures, loops & conditions."
        }
      }
    },
    si: {
      brandName: "ND ICT HUB",
      brandSub: "ප්‍රායෝගික කේතන මධ්‍යස්ථානය",
      welcomeBadge: "ප්‍රායෝගික ICT ඉගෙනුම",
      welcomeSubtitle: "Python, HTML, CSS, PHP, Pascal සහ SQL ඔබේ දුරකථනයෙන්ම පුහුණු වන්න.",
      welcomeLoading: "Coding Labs සූදානම් වෙමින් පවතී...",
      onboardHeading: "ND ICT HUB වෙත සාදරයෙන් පිළිගනිමු",
      onboardDesc: "ඔබේ ප්‍රායෝගික වැඩබිම ආරම්භ කිරීම සඳහා පහතින් ඔබේ නම (Username) ඇතුළත් කරන්න.",
      usernameLabel: "ඔබේ නම / Username (අනිවාර්යයි)",
      usernamePlaceholder: "උදා: කසුන් පෙරේරා",
      usernameError: "ඇතුළු වීමට පෙර කරුණාකර ඔබේ නම ඇතුළත් කරන්න.",
      enterAppBtn: "ND ICT HUB වෙත පිවිසෙන්න",
      greetingMorning: "සුබ උදෑසනක්",
      greetingAfternoon: "සුබ දහවලක්",
      greetingEvening: "සුබ සැන්දෑවක්",
      greetingNight: "සුබ රාත්‍රියක්",
      timeLabelMorning: "උදෑසන සැසිය",
      timeLabelAfternoon: "දහවල් සැසිය",
      timeLabelEvening: "සැන්දෑ සැසිය",
      timeLabelNight: "රාත්‍රී අධ්‍යයන සැසිය",
      greetingSubMorning: "නැවුම් මනසකින් අද දවසේ ICT ප්‍රායෝගික වැඩ අරඹන්න!",
      greetingSubAfternoon: "දිගටම ඉගෙන ගන්න! ඔබේ කේත සහ නිර්මාණ පරීක්ෂා කරන්න.",
      greetingSubEvening: "තර්කනය සහ ක්‍රමලේඛන කුසලතා පුහුණු වීමට හොඳම වේලාවයි.",
      greetingSubNight: "නිහඬ රාත්‍රී අධ්‍යයන ප්‍රකාරය සක්‍රීයයි. සාර්ථකව ඉගෙන ගන්න!",
      labsSectionTitle: "ප්‍රායෝගික Coding Labs",
      labsSectionBadge: "Offline Labs 6ක්",
      tipText: "Labs හයම අන්තර්ජාලය නැතිව ක්‍රියා කරයි. ඔබ ලියන කේතය මේ උපාංගයේ සුරැකේ.",
      backHome: "මුල් පිටුව",
      runCode: "ධාවනය",
      clearCode: "මකන්න",
      resetCode: "මුල් කේතය",
      outputTitleConsole: "ක්‍රියාත්මක ප්‍රතිඵලය",
      outputTitlePreview: "සජීවී පෙරදසුන (Preview)",
      running: "ධාවනය වෙමින්…", ready: "සූදානම්", failed: "දෝෂයකි", emptyResult: "ප්‍රතිදානයක් නොමැතිව වැඩසටහන අවසන් විය.",
      timeout: "කාල සීමාව ඉක්මවා ඇත. ලූප පරීක්ෂා කර නැවත උත්සාහ කරන්න.",
      runnerError: "කේතය ධාවනය කළ නොහැක. Android System WebView පරීක්ෂා කර නැවත උත්සාහ කරන්න.",
      saveError: "වෙනස්කම් සුරැකිය නොහැක. පිටවීමට පෙර කේතය පිටපත් කරන්න.",
      readyOutput: "ප්‍රතිඵලය බැලීමට 'ධාවනය' (Run) බොත්තම ඔබන්න.",
      executedIn: "ක්‍රියාත්මක කාලය: {ms} ms",
      renderedLive: "සජීවීව පෙන්වයි",
      inputTitle: "ආදානය (Input) ලබා දෙන්න",
      inputSubmit: "යොමු කරන්න",
      inputCancel: "අවලංගුයි",
      editNameTitle: "Username වෙනස් කරන්න",
      editNameDesc: "ඔබේ සුබපැතුම් පණිවිඩයේ පෙන්වන නම මෙහිදී වෙනස් කළ හැක.",
      saveNameBtn: "සුරකින්න",
      cancelBtn: "අවලංගුයි",
      dockHome: "මුල් පිටුව",
      sqlOutput: "විමසුම් ප්‍රතිඵල",
      sqlSeed: "ආදර්ශ වගු",
      sqlSchema: "තීරු බලන්න",
      sqlFresh: "ධාවනය කරන හැම වාරයකම දත්ත ගබඩාව මුල සිට සැකසේ. SQL කේතය සුරැකේ.",
      sqlEmpty: "SQL විධානයක් ලියා ධාවනය කරන්න.",
      sqlLimit: "උපරිමය විධාන 64ක්, ප්‍රතිඵල වගු 12ක් සහ වගුවකට තීරු 32කි.",
      sqlSize: "අක්ෂර 65,536කට සීමා කර null අක්ෂර ඉවත් කරන්න.",
      sqlUnavailable: "SQLite ආරම්භ කළ නොහැක. Android System WebView යාවත්කාලීන කර නැවත උත්සාහ කරන්න.",
      sqlSummary: "විධාන: {n}  ·  වෙනස් වූ පේළි: {c}",
      sqlRows: "පේළි: {n}",
      sqlCapped: "ප්‍රතිඵලවලින් කොටසක් පමණක් පෙන්වයි. LIMIT යොදන්න හෝ අඩු තීරු ගණනක් තෝරන්න.",
      sqlReady: "විමසුමේ ප්‍රතිඵල බැලීමට ධාවනය කරන්න.",
      credits: "ලාංඡන සහ දායකත්වය",
      labs: {
        sql: { title: "SQL Lab", tag: "SQLite", desc: "ලකුණු සොයන්න, වගු සම්බන්ධ කරන්න, ඔබේම දත්ත ගබඩාවක් සාදන්න." },
        python: {
          title: "Python Lab",
          tag: "Python 3",
          desc: "විචල්‍ය, Loop, Function සහ ප්‍රායෝගික Python කේත ධාවනය කරන්න."
        },
        html: {
          title: "HTML Lab",
          tag: "HTML5",
          desc: "වෙබ් පිටු, වගු සහ ආකෘති නිර්මාණය කර සජීවීව පරීක්ෂා කරන්න."
        },
        css: {
          title: "CSS Lab",
          tag: "CSS3",
          desc: "වර්ණ, Glassmorphism කාඩ්පත් සහ Flexbox සැකසුම් සජීවීව අත්හදා බලන්න."
        },
        php: {
          title: "PHP Lab",
          tag: "PHP 8",
          desc: "PHP විචල්‍ය, Array, Loop සහ HTML ප්‍රතිදානය පුහුණු වන්න."
        },
        pascal: {
          title: "Pascal Lab",
          tag: "O/L & A/L",
          desc: "O/L සහ A/L ICT සඳහා Pascal වැඩසටහන් ලියා ප්‍රතිඵල ලබා ගන්න."
        }
      }
    }
  };

  var SKY_SVGS = {
    morning: '<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">' +
      '<defs><radialGradient id="mSun" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#FEF08A"/><stop offset="65%" stop-color="#F59E0B"/><stop offset="100%" stop-color="#EA580C"/></radialGradient></defs>' +
      '<circle cx="32" cy="34" r="14" fill="url(#mSun)"/>' +
      '<g stroke="#FCD34D" stroke-width="2.6" stroke-linecap="round">' +
      '<line x1="32" y1="10" x2="32" y2="15"/><line x1="15" y1="17" x2="18.5" y2="20.5"/>' +
      '<line x1="49" y1="17" x2="45.5" y2="20.5"/><line x1="8" y1="34" x2="13" y2="34"/><line x1="51" y1="34" x2="56" y2="34"/>' +
      '</g>' +
      '<path d="M12 46H52" stroke="#38BDF8" stroke-width="2.5" stroke-linecap="round" opacity="0.7"/>' +
      '<path d="M18 52H46" stroke="#7DD3FC" stroke-width="2" stroke-linecap="round" opacity="0.45"/>' +
      '</svg>',
    afternoon: '<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">' +
      '<defs><radialGradient id="aSun" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#FFFBEB"/><stop offset="55%" stop-color="#FACC15"/><stop offset="100%" stop-color="#F59E0B"/></radialGradient></defs>' +
      '<circle cx="32" cy="32" r="15" fill="url(#aSun)"/>' +
      '<g stroke="#FDE047" stroke-width="2.8" stroke-linecap="round">' +
      '<line x1="32" y1="6" x2="32" y2="12"/><line x1="32" y1="52" x2="32" y2="58"/>' +
      '<line x1="6" y1="32" x2="12" y2="32"/><line x1="52" y1="32" x2="58" y2="32"/>' +
      '<line x1="13.6" y1="13.6" x2="17.9" y2="17.9"/><line x1="46.1" y1="46.1" x2="50.4" y2="50.4"/>' +
      '<line x1="50.4" y1="13.6" x2="46.1" y2="17.9"/><line x1="17.9" y1="46.1" x2="13.6" y2="50.4"/>' +
      '</g>' +
      '</svg>',
    evening: '<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">' +
      '<defs><linearGradient id="eSun" x1="32" y1="20" x2="32" y2="48" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#FBBF24"/><stop offset="55%" stop-color="#F97316"/><stop offset="100%" stop-color="#DC2626"/></linearGradient></defs>' +
      '<path d="M17 42C17 33.7 23.7 27 32 27C40.3 27 47 33.7 47 42H17Z" fill="url(#eSun)"/>' +
      '<path d="M10 43H54" stroke="#FB923C" stroke-width="2.6" stroke-linecap="round"/>' +
      '<path d="M16 49H48" stroke="#60A5FA" stroke-width="2.2" stroke-linecap="round" opacity="0.65"/>' +
      '<circle cx="17" cy="20" r="1.5" fill="#FDE68A"/><circle cx="48" cy="18" r="1.8" fill="#BAE6FD"/>' +
      '</svg>',
    night: '<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">' +
      '<defs><linearGradient id="nMoon" x1="18" y1="14" x2="46" y2="50" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#F8FAFC"/><stop offset="100%" stop-color="#60A5FA"/></linearGradient></defs>' +
      '<path d="M40.5 14.5C30.8 15.6 23.3 23.9 23.3 33.9C23.3 44.6 32 53.3 42.7 53.3C45.3 53.3 47.8 52.8 50 51.9C47.2 53.9 43.7 55 40 55C28.4 55 19 45.6 19 34C19 22.8 27.8 13.7 38.8 13.1C39.4 13.5 40 14 40.5 14.5Z" fill="url(#nMoon)"/>' +
      '<circle cx="46" cy="18" r="2.2" fill="#BAE6FD"/><circle cx="51" cy="30" r="1.5" fill="#E0F2FE"/>' +
      '<circle cx="15" cy="19" r="1.4" fill="#93C5FD"/><circle cx="42" cy="40" r="1.3" fill="#FDE68A"/>' +
      '</svg>'
  };

  var LAB_SAMPLES = {
    sql: [
      { label: "SELECT", code: "SELECT name, marks\nFROM students\nWHERE marks >= 75\nORDER BY marks DESC;" },
      { label: "JOIN", code: "SELECT s.name, c.name AS class, s.marks\nFROM students AS s\nJOIN classes AS c ON s.class_id = c.id\nORDER BY c.name, s.marks DESC;" },
      { label: "GROUP BY", code: "SELECT c.name AS class,\n       COUNT(*) AS pupils,\n       ROUND(AVG(s.marks), 1) AS average\nFROM classes AS c\nJOIN students AS s ON c.id = s.class_id\nGROUP BY c.id, c.name\nHAVING AVG(s.marks) >= 70\nORDER BY average DESC;" },
      { label: "CREATE + INSERT", seed: false, code: "CREATE TABLE books (\n  id INTEGER PRIMARY KEY,\n  title TEXT NOT NULL,\n  price INTEGER\n);\n\nINSERT INTO books VALUES\n  (1, 'ICT Basics', 450),\n  (2, 'Learning SQL', 680);\n\nSELECT * FROM books;" },
      { label: "UPDATE + DELETE", code: "UPDATE students\nSET marks = marks + 5\nWHERE id = 2;\n\nDELETE FROM students WHERE id = 6;\n\nSELECT name, marks FROM students\nORDER BY marks DESC;" },
      { label: "Subquery", code: "SELECT ROUND(AVG(marks), 1) AS mean\nFROM students;\n\nSELECT name, marks FROM students\nWHERE marks > (SELECT AVG(marks)\n               FROM students)\nORDER BY marks DESC;" }
    ],
    python: [
      {
        label: "Hello & Variables",
        code: 'name = "ND ICT HUB"\nyear = 2026\nprint("Welcome to", name)\nprint("Practical Python", year)'
      },
      {
        label: "Loop & Sum",
        code: 'total = 0\nfor i in range(1, 6):\n    total = total + i\n    print("Step", i, "-> Total:", total)\nprint("Final Sum =", total)'
      },
      {
        label: "Grade Check",
        code: 'marks = 78\nif marks >= 75:\n    grade = "A"\nelif marks >= 65:\n    grade = "B"\nelif marks >= 50:\n    grade = "C"\nelse:\n    grade = "F"\nprint("Marks:", marks, "| Grade:", grade)'
      },
      {
        label: "Function & Input",
        code: 'def square(n):\n    return n * n\n\nnum = int(input("Enter a number:"))\nprint("Square of", num, "is", square(num))'
      }
    ],
    html: [
      {
        label: "Profile Card",
        code: '<div style="font-family:sans-serif; padding:18px; background:#09152b; color:#f8fafc; border-radius:14px;">\n  <h2 style="color:#38bdf8; margin-top:0;">ND ICT HUB</h2>\n  <p>Welcome to your <strong>HTML5 Practical Lab</strong>.</p>\n  <ul>\n    <li>Clean Semantic Tags</li>\n    <li>Instant Live Preview</li>\n  </ul>\n</div>'
      },
      {
        label: "ICT Table",
        code: '<style>\n  body { font-family: sans-serif; padding: 14px; background: #0f172a; color: #e2e8f0; }\n  table { width: 100%; border-collapse: collapse; }\n  th, td { border: 1px solid #38bdf8; padding: 8px; text-align: left; }\n  th { background: #1e3a8a; color: #fff; }\n</style>\n<h3>Subject Marks</h3>\n<table>\n  <tr><th>Subject</th><th>Score</th></tr>\n  <tr><td>Python</td><td>92</td></tr>\n  <tr><td>Pascal</td><td>88</td></tr>\n</table>'
      },
      {
        label: "Login Form",
        code: '<div style="font-family:sans-serif; padding:16px; background:#0b162c; color:#fff; border-radius:12px;">\n  <h3>Student Registration</h3>\n  <label>Name:</label><br>\n  <input type="text" placeholder="Enter name" style="padding:8px; width:90%; margin:6px 0;"><br>\n  <button style="padding:8px 16px; background:#0284c7; color:#fff; border:none; border-radius:8px;">Register</button>\n</div>'
      }
    ],
    css: [
      {
        label: "Glass Card",
        css: 'body {\n  margin: 0;\n  min-height: 100vh;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  background: linear-gradient(135deg, #030712, #0f2854);\n  font-family: sans-serif;\n}\n.card {\n  width: 82%;\n  padding: 20px;\n  border-radius: 18px;\n  background: rgba(255, 255, 255, 0.08);\n  border: 1px solid rgba(56, 189, 248, 0.45);\n  color: #f8fafc;\n  box-shadow: 0 12px 28px rgba(0,0,0,0.45);\n}\n.btn {\n  margin-top: 10px;\n  padding: 9px 16px;\n  border: none;\n  border-radius: 10px;\n  background: linear-gradient(90deg, #2563eb, #38bdf8);\n  color: #fff;\n  font-weight: bold;\n}',
        html: '<div class="card">\n  <h2 style="margin:0 0 6px; color:#7dd3fc;">ND ICT HUB</h2>\n  <p style="margin:0; font-size:14px; color:#cbd5e1;">Modern Glassmorphism CSS Card</p>\n  <button class="btn">Explore CSS</button>\n</div>'
      },
      {
        label: "Flexbox Badges",
        css: 'body {\n  margin: 0;\n  padding: 18px;\n  background: #060d1c;\n  font-family: sans-serif;\n}\n.row {\n  display: flex;\n  gap: 10px;\n  flex-wrap: wrap;\n}\n.box {\n  flex: 1;\n  min-width: 90px;\n  padding: 16px 10px;\n  text-align: center;\n  border-radius: 12px;\n  background: linear-gradient(145deg, #1d4ed8, #0284c7);\n  color: white;\n  font-weight: bold;\n}',
        html: '<div class="row">\n  <div class="box">Python</div>\n  <div class="box">HTML</div>\n  <div class="box">CSS</div>\n  <div class="box">PHP</div>\n  <div class="box">Pascal</div>\n  <div class="box">SQL</div>\n</div>'
      }
    ],
    php: [
      {
        label: "Variables & Echo",
        code: '<?php\n$hub = "ND ICT HUB";\n$students = 120;\necho "Welcome to $hub!\\n";\necho "Active learners: " . $students . "\\n";\n?>'
      },
      {
        label: "Arrays & Foreach",
        code: '<?php\n$langs = ["Python", "HTML", "CSS", "PHP", "Pascal", "SQL"];\necho "Available Labs (" . count($langs) . "):\\n";\nforeach ($langs as $i => $item) {\n    echo ($i + 1) . ". " . $item . "\\n";\n}\n?>'
      },
      {
        label: "Function & Logic",
        code: '<?php\nfunction checkPass($mark) {\n    if ($mark >= 50) {\n        return "PASS";\n    } else {\n        return "TRY AGAIN";\n    }\n}\n\n$scores = [85, 42, 67];\nforeach ($scores as $s) {\n    echo "Mark $s => " . checkPass($s) . "\\n";\n}\n?>'
      }
    ],
    pascal: [
      {
        label: "Hello Pascal",
        code: "program HelloND;\nbegin\n  writeln('Welcome to ND ICT HUB');\n  writeln('Pascal Practical Lab');\nend."
      },
      {
        label: "For Loop & Sum",
        code: "program SumNumbers;\nvar\n  i, total : integer;\nbegin\n  total := 0;\n  for i := 1 to 5 do\n  begin\n    total := total + i;\n    writeln('i = ', i, ' | total = ', total);\n  end;\n  writeln('Final Sum = ', total);\nend."
      },
      {
        label: "Grade Condition",
        code: "program GradeChecker;\nvar\n  marks : integer;\nbegin\n  writeln('Enter marks (0-100):');\n  readln(marks);\n  if marks >= 75 then\n    writeln('Grade: A (Distinction)')\n  else if marks >= 50 then\n    writeln('Grade: Pass')\n  else\n    writeln('Grade: Fail');\nend."
      },
      {
        label: "Procedure Demo",
        code: "program AreaCalc;\nvar\n  w, h : integer;\n\nprocedure ShowArea(a, b : integer);\nbegin\n  writeln('Width = ', a, ', Height = ', b);\n  writeln('Area = ', a * b);\nend;\n\nbegin\n  w := 8;\n  h := 5;\n  ShowArea(w, h);\nend."
      }
    ]
  };

  global.ND_I18N = TRANSLATIONS;
  global.ND_SKY_SVGS = SKY_SVGS;
  global.ND_LAB_SAMPLES = LAB_SAMPLES;
})(window);
