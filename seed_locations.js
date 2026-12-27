const Database = require('sqlite3').Database;

const DB_PATH = 'C:\\Users\\pakas\\Desktop\\Campus Navigator\\instance\\campus_navigator.db';

const LOCATION_CATEGORIES = [
  ["building", "Building"],
  ["department", "Search"],
  ["laboratory", "FlaskConical"],
  ["library", "BookOpen"],
  ["hostel", "Bed"],
  ["canteen", "Coffee"],
  ["sports", "Basketball"],
  ["auditorium", "Music"],
  ["parking", "Parking"],
  ["medical", "Heart"],
  ["other", "MoreHorizontal"],
];

const LOCATIONS = [
  ["Main Administration Building",
   "The central administrative building housing the university offices and registrar services.",
   "building", 20.5939, 78.9631,
   "University Campus, Main Road", "9:00 AM - 5:00 PM"],
  ["Science Complex",
   "Houses chemistry, physics, and biology laboratories along with lecture halls.",
   "building", 20.5947, 78.9637,
   "Science Wing, Campus Area", "8:00 AM - 10:00 PM"],
  ["Computer Science Department",
   "Department of Computer Science and Engineering offering undergraduate and graduate programs.",
   "department", 20.5934, 78.9624,
   "Academic Block B", "9:00 AM - 6:00 PM"],
  ["Mathematics Department",
   "Mathematics and statistics department with research labs and tutoring center.",
   "department", 20.5930, 78.9620,
   "Academic Block A", "9:00 AM - 5:00 PM"],
  ["Computer Lab A",
   "Modern computer laboratory with 50 workstations and specialized software for programming and data science.",
   "laboratory", 20.5942, 78.9632,
   "Science Complex, Room 201", "8:00 AM - 8:00 PM"],
  ["Physics Lab",
   "Physics laboratory with equipment for optics, mechanics, and modern physics experiments.",
   "laboratory", 20.5939, 78.9627,
   "Science Complex, Room 305", "8:00 AM - 6:00 PM"],
  ["University Library",
   "Main library with extensive book collections, study rooms, and digital resources.",
   "library", 20.5922, 78.9612,
   "Campus Center", "7:00 AM - 11:00 PM"],
  ["Engineering Library",
   "Specialized engineering resources including journals, technical reports, and study spaces.",
   "library", 20.5917, 78.9607,
   "Engineering Complex", "7:30 AM - 10:00 PM"],
  ["Boys Hostel",
   "Residential hostel for male students with mess facilities and common rooms.",
   "hostel", 20.5952, 78.9642,
   "Hostel Campus, Phase 2", "24 hours"],
  ["Girls Hostel",
   "Residential hostel for female students with security and common areas.",
   "hostel", 20.5950, 78.9640,
   "Hostel Campus, Phase 1", "24 hours"],
  ["Main Canteen",
   "Central canteen offering vegetarian and non-vegetarian options at affordable prices.",
   "canteen", 20.5937, 78.9627,
   "Campus Center", "8:00 AM - 10:00 PM"],
  ["Café Coffee Day",
   "Coffee shop with snacks and beverages in the academic block area.",
   "canteen", 20.5933, 78.9622,
   "Academic Block C", "9:00 AM - 11:00 PM"],
  ["Sports Complex",
   "Multi-sports facility with cricket, football, basketball, and tennis courts.",
   "sports", 20.5962, 78.9652,
   "Sports Campus", "6:00 AM - 10:00 PM"],
  ["Tennis Courts",
   "Outdoor tennis courts available for student and staff use.",
   "sports", 20.5957, 78.9647,
   "Sports Complex", "6:00 AM - 9:00 PM"],
  ["Grand Auditorium",
   "Large auditorium for events, seminars, cultural programs, and examinations.",
   "auditorium", 20.5912, 78.9602,
   "Cultural Campus", "9:00 AM - 9:00 PM"],
  ["Central Parking",
   "Multi-level parking facility with 500+ spaces for students and staff.",
   "parking", 20.5944, 78.9634,
   "Campus Entrance", "24 hours"],
  ["Student Health Center",
   "Medical clinic providing primary care, first aid, and health services for students.",
   "medical", 20.5927, 78.9617,
   "Medical Campus", "8:00 AM - 6:00 PM"],
  ["Gallery of Arts",
   "Art gallery showcasing student and faculty artwork throughout the year.",
   "other", 20.5920, 78.9614,
   "Arts Campus", "10:00 AM - 6:00 PM"],
];

function seedDatabase() {
  const db = new Database(DB_PATH);

  db.serialize(() => {
    console.log("Inserting location categories...");
    const stmtCat = db.prepare("INSERT OR IGNORE INTO location_categories (name, icon_class) VALUES (?, ?)");
    LOCATION_CATEGORIES.forEach(([name, icon]) => {
      stmtCat.run(name, icon, function(err) {
        if (err) console.log(`  Warning: Could not insert category ${name}: ${err.message}`);
      });
    });
    stmtCat.finalize();

    console.log("Inserting locations...");
    const stmtLoc = db.prepare(
      `INSERT INTO locations (name, description, category_id, latitude, longitude, address, opening_hours)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    );

    LOCATIONS.forEach(([name, desc, cat, lat, lng, addr, hours]) => {
      db.get("SELECT id FROM location_categories WHERE name = ?", [cat], (err, row) => {
        const categoryId = row ? row.id : 10;
        stmtLoc.run(name, desc, categoryId, lat, lng, addr, hours, function(err) {
          if (err) console.log(`  Warning: Could not insert location ${name}: ${err.message}`);
        });
      });
    });

    stmtLoc.finalize((err) => {
      if (err) console.log("Error finalizing locations:", err.message);
      db.get("SELECT COUNT(*) AS cnt FROM location_categories", (err, row) => {
        const catCount = row ? row.cnt : 0;
        db.get("SELECT COUNT(*) AS cnt FROM locations", (err, row2) => {
          const locCount = row2 ? row2.cnt : 0;
          console.log(`\nDatabase seeded successfully!`);
          console.log(`  Categories: ${catCount}`);
          console.log(`  Locations: ${locCount}`);
          db.close();
        });
      });
    });
  });
}

seedDatabase();
