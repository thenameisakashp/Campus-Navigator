"""Seed script to add demonstration location data to the Campus Navigator database.

IMPORTANT: This is demonstration data only. These are not real campus coordinates.
If this data is presented as real, it must be clearly identified as demonstration/seed data.
"""

import sqlite3
import os

DB_PATH = r"C:\Users\pakas\Desktop\Campus Navigator\instance\campus_navigator.db"

# Demonstration data - clearly labeled as such
LOCATION_CATEGORIES = [
    {"name": "building", "icon": "Building"},
    {"name": "department", "icon": "Search"},
    {"name": "laboratory", "icon": "FlaskConical"},
    {"name": "library", "icon": "BookOpen"},
    {"name": "hostel", "icon": "Bed"},
    {"name": "canteen", "icon": "Coffee"},
    {"name": "sports", "icon": "Basketball"},
    {"name": "auditorium", "icon": "Music"},
    {"name": "parking", "icon": "Parking"},
    {"name": "medical", "icon": "Heart"},
    {"name": "other", "icon": "MoreHorizontal"},
]

# Demonstration locations with real-looking but fictional coordinates
LOCATIONS = [
    # Buildings
    {
        "name": "Main Administration Building",
        "description": "The central administrative building housing the university offices and registrar services.",
        "category": "building",
        "latitude": 20.5937 + 0.002,
        "longitude": 78.9629 + 0.001,
        "address": "University Campus, Main Road",
        "opening_hours": "9:00 AM - 5:00 PM",
    },
    {
        "name": "Science Complex",
        "description": "Houses chemistry, physics, and biology laboratories along with lecture halls.",
        "category": "building",
        "latitude": 20.5945 + 0.002,
        "longitude": 78.9635 + 0.001,
        "address": "Science Wing, Campus Area",
        "opening_hours": "8:00 AM - 10:00 PM",
    },
    # Departments
    {
        "name": "Computer Science Department",
        "description": "Department of Computer Science and Engineering offering undergraduate and graduate programs.",
        "category": "department",
        "latitude": 20.5932 + 0.002,
        "longitude": 78.9622 + 0.001,
        "address": "Academic Block B",
        "opening_hours": "9:00 AM - 6:00 PM",
    },
    {
        "name": "Mathematics Department",
        "description": "Mathematics and statistics department with research labs and tutoring center.",
        "category": "department",
        "latitude": 20.5928 + 0.002,
        "longitude": 78.9618 + 0.001,
        "address": "Academic Block A",
        "opening_hours": "9:00 AM - 5:00 PM",
    },
    # Laboratories
    {
        "name": "Computer Lab A",
        "description": "Modern computer laboratory with 50 workstations and specialized software for programming and data science.",
        "category": "laboratory",
        "latitude": 20.5940 + 0.001,
        "longitude": 78.9630 + 0.001,
        "address": "Science Complex, Room 201",
        "opening_hours": "8:00 AM - 8:00 PM",
    },
    {
        "name": "Physics Lab",
        "description": "Physics laboratory with equipment for optics, mechanics, and modern physics experiments.",
        "category": "laboratory",
        "latitude": 20.5938 + 0.001,
        "longitude": 78.9625 + 0.001,
        "address": "Science Complex, Room 305",
        "opening_hours": "8:00 AM - 6:00 PM",
    },
    # Libraries
    {
        "name": "University Library",
        "description": "Main library with extensive book collections, study rooms, and digital resources.",
        "category": "library",
        "latitude": 20.5920 + 0.002,
        "longitude": 78.9610 + 0.001,
        "address": "Campus Center",
        "opening_hours": "7:00 AM - 11:00 PM",
    },
    {
        "name": "Engineering Library",
        "description": "Specialized engineering resources including journals, technical reports, and study spaces.",
        "category": "library",
        "latitude": 20.5915 + 0.002,
        "longitude": 78.9605 + 0.001,
        "address": "Engineering Complex",
        "opening_hours": "7:30 AM - 10:00 PM",
    },
    # Hostels
    {
        "name": "Boys Hostel",
        "description": "Residential hostel for male students with mess facilities and common rooms.",
        "category": "hostel",
        "latitude": 20.5950 + 0.002,
        "longitude": 78.9640 + 0.001,
        "address": "Hostel Campus, Phase 2",
        "opening_hours": "24 hours",
    },
    {
        "name": "Girls Hostel",
        "description": "Residential hostel for female students with security and common areas.",
        "category": "hostel",
        "latitude": 20.5948 + 0.002,
        "longitude": 78.9638 + 0.001,
        "address": "Hostel Campus, Phase 1",
        "opening_hours": "24 hours",
    },
    # Canteens
    {
        "name": "Main Canteen",
        "description": "Central canteen offering vegetarian and non-vegetarian options at affordable prices.",
        "category": "canteen",
        "latitude": 20.5935 + 0.001,
        "longitude": 78.9625 + 0.001,
        "address": "Campus Center",
        "opening_hours": "8:00 AM - 10:00 PM",
    },
    {
        "name": "Café Coffee Day",
        "description": "Coffee shop with snacks and beverages in the academic block area.",
        "category": "canteen",
        "latitude": 20.5932 + 0.001,
        "longitude": 78.9620 + 0.001,
        "address": "Academic Block C",
        "opening_hours": "9:00 AM - 11:00 PM",
    },
    # Sports
    {
        "name": "Sports Complex",
        "description": "Multi-sports facility with cricket, football, basketball, and tennis courts.",
        "category": "sports",
        "latitude": 20.5960 + 0.002,
        "longitude": 78.9650 + 0.001,
        "address": "Sports Campus",
        "opening_hours": "6:00 AM - 10:00 PM",
    },
    {
        "name": "Tennis Courts",
        "description": "Outdoor tennis courts available for student and staff use.",
        "category": "sports",
        "latitude": 20.5955 + 0.001,
        "longitude": 78.9645 + 0.001,
        "address": "Sports Complex",
        "opening_hours": "6:00 AM - 9:00 PM",
    },
    # Auditorium
    {
        "name": "Grand Auditorium",
        "description": "Large auditorium for events, seminars, cultural programs, and examinations.",
        "category": "auditorium",
        "latitude": 20.5910 + 0.002,
        "longitude": 78.9600 + 0.001,
        "address": "Cultural Campus",
        "opening_hours": "9:00 AM - 9:00 PM",
    },
    # Parking
    {
        "name": "Central Parking",
        "description": "Multi-level parking facility with 500+ spaces for students and staff.",
        "category": "parking",
        "latitude": 20.5942 + 0.001,
        "longitude": 78.9632 + 0.001,
        "address": "Campus Entrance",
        "opening_hours": "24 hours",
    },
    # Medical
    {
        "name": "Student Health Center",
        "description": "Medical clinic providing primary care, first aid, and health services for students.",
        "category": "medical",
        "latitude": 20.5925 + 0.001,
        "longitude": 78.9615 + 0.001,
        "address": "Medical Campus",
        "opening_hours": "8:00 AM - 6:00 PM",
    },
    # Other
    {
        "name": "Gallery of Arts",
        "description": "Art gallery showcasing student and faculty artwork throughout the year.",
        "category": "other",
        "latitude": 20.5918 + 0.001,
        "longitude": 78.9612 + 0.001,
        "address": "Arts Campus",
        "opening_hours": "10:00 AM - 6:00 PM",
    },
]

def seed_database():
    if not os.path.exists(DB_PATH):
        print(f"Database not found at {DB_PATH}")
        return False

    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    # Insert location categories
    print("Inserting location categories...")
    for cat in LOCATION_CATEGORIES:
        try:
            cursor.execute(
                "INSERT OR IGNORE INTO location_categories (name, icon_class) VALUES (?, ?)",
                (cat["name"], cat["icon"])
            )
        except Exception as e:
            print(f"  Warning: Could not insert category {cat['name']}: {e}")

    # Insert locations
    print("Inserting locations...")
    for loc in LOCATIONS:
        # Get category_id
        cursor.execute("SELECT id FROM location_categories WHERE name = ?", (loc["category"],))
        cat_row = cursor.fetchone()
        category_id = cat_row[0] if cat_row else 10  # fallback to other

        try:
            cursor.execute(
                """INSERT INTO locations
                   (name, description, category_id, latitude, longitude, address, opening_hours)
                   VALUES (?, ?, ?, ?, ?, ?, ?)""",
                (loc["name"], loc["description"], category_id,
                 loc["latitude"], loc["longitude"], loc["address"], loc["opening_hours"])
            )
        except Exception as e:
            print(f"  Warning: Could not insert location {loc['name']}: {e}")

    conn.commit()

    # Verify
    cursor.execute("SELECT COUNT(*) FROM location_categories")
    cat_count = cursor.fetchone()[0]
    cursor.execute("SELECT COUNT(*) FROM locations")
    loc_count = cursor.fetchone()[0]

    print(f"\nDatabase seeded successfully!")
    print(f"  Categories: {cat_count}")
    print(f"  Locations: {loc_count}")

    conn.close()
    return True

if __name__ == "__main__":
    seed_database()