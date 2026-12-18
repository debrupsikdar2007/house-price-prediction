"""SQLite helpers: creates tables and seeds sample properties."""
import sqlite3

DB_PATH = "stayfinder.db"

SCHEMA = """
CREATE TABLE IF NOT EXISTS properties (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    type TEXT NOT NULL,          -- PG, Mess, Rent, Buy
    area TEXT NOT NULL,
    price REAL NOT NULL,         -- rupees per month, or lakh for Buy
    sharing INTEGER DEFAULT 0,
    gender TEXT DEFAULT 'Any',   -- Male, Female, Any
    amenities TEXT DEFAULT '',   -- comma separated
    sqft INTEGER,
    lat REAL, lng REAL,
    station REAL, airport REAL, road REAL
);
CREATE TABLE IF NOT EXISTS enquiries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    property_id INTEGER,
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    message TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
"""

# name, type, area, price, sharing, gender, amenities, sqft, lat, lng, station, airport, road
SEED = [
    # --- Existing 10 Listings ---
    ("Green Nest PG", "PG", "Salt Lake", 7500, 2, "Female", "Wi-Fi,AC,Food,Laundry,Hot & cold water", None, 22.5867, 88.4171, 0.8, 9.5, 0.2),
    ("Scholars' PG", "PG", "Jadavpur", 5500, 3, "Male", "Wi-Fi,Kitchen,Washing machine", None, 22.4960, 88.3714, 0.5, 15.0, 0.3),
    ("Maa Annapurna Mess", "Mess", "Jadavpur", 3200, 2, "Male", "Food,Kitchen,Hot & cold water", None, 22.4985, 88.3680, 0.7, 15.5, 0.1),
    ("Sunrise Girls Mess", "Mess", "Dum Dum", 3800, 1, "Female", "Food,Wi-Fi,Laundry", None, 22.6270, 88.4230, 0.4, 3.2, 0.2),
    ("Riverside PG", "PG", "Howrah", 4800, 4, "Male", "Wi-Fi,Washing machine,Hot & cold water", None, 22.5850, 88.3420, 0.6, 14.0, 0.4),
    ("2 BHK, Lake View", "Rent", "Salt Lake", 18000, 0, "Any", "Kitchen,AC,Wi-Fi,Washing machine", 900, 22.5800, 88.4150, 1.1, 9.0, 0.3),
    ("1 BHK near Metro", "Rent", "Dum Dum", 9500, 0, "Any", "Kitchen,Hot & cold water", 520, 22.6200, 88.4090, 0.3, 3.8, 0.2),
    ("3 BHK Family Flat", "Buy", "Barasat", 58, 0, "Any", "Kitchen,Hot & cold water", 1250, 22.7240, 88.4800, 1.5, 10.0, 0.5),
    ("2 BHK Apartment", "Buy", "Kalyani", 36, 0, "Any", "Kitchen,Wi-Fi", 880, 22.9750, 88.4340, 1.2, 38.0, 0.6),
    ("Campus Edge PG", "PG", "Kalyani", 4200, 2, "Male", "Wi-Fi,Food,Laundry", None, 22.9780, 88.4400, 0.9, 39.0, 0.3),

    # --- 10 New Kolkata Listings ---
    ("TechHub Boys PG", "PG", "Salt Lake", 8500, 2, "Male", "Wi-Fi,AC,Food,Laundry", None, 22.5735, 88.4331, 0.6, 10.5, 0.2),
    ("1 BHK Studio, 8B Bus Stand", "Rent", "Jadavpur", 12500, 0, "Any", "Wi-Fi,AC,Kitchen,Hot & cold water", 500, 22.4965, 88.3711, 0.4, 15.2, 0.1),
    ("Metro Link Boys PG", "PG", "Dum Dum", 5200, 3, "Male", "Wi-Fi,Food,Laundry", None, 22.6212, 88.3930, 0.3, 4.1, 0.2),
    ("2 BHK Flat, Nagerbazar", "Rent", "Dum Dum", 13500, 0, "Any", "Kitchen,Wi-Fi,Washing machine", 820, 22.6165, 88.4140, 1.0, 3.5, 0.2),
    ("Green Park Boys PG", "PG", "Barasat", 4800, 2, "Male", "Wi-Fi,Food,Hot & cold water", None, 22.7248, 88.4855, 0.8, 10.2, 0.3),
    ("Barasat Station Mess", "Mess", "Barasat", 2400, 2, "Male", "Food,Kitchen", None, 22.7190, 88.4775, 0.3, 9.8, 0.2),
    ("2 BHK near Colony More", "Rent", "Barasat", 9500, 0, "Any", "Kitchen,Hot & cold water", 840, 22.7215, 88.4810, 1.1, 9.5, 0.2),
    ("Salkia Girls PG", "PG", "Howrah", 5000, 2, "Female", "Wi-Fi,Food,Laundry,Hot & cold water", None, 22.6010, 88.3465, 1.2, 13.5, 0.3),
    ("2 BHK, Shibpur", "Rent", "Howrah", 13000, 0, "Any", "Kitchen,AC,Hot & cold water", 880, 22.5625, 88.3180, 1.4, 16.0, 0.4),
    ("University Boys Mess", "Mess", "Kalyani", 2600, 2, "Male", "Wi-Fi,Food,Kitchen", None, 22.9860, 88.4480, 0.5, 40.0, 0.3),
    
    
    
]


def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    conn = get_db()
    conn.executescript(SCHEMA)
    if conn.execute("SELECT COUNT(*) FROM properties").fetchone()[0] == 0:
        conn.executemany(
            """INSERT INTO properties
               (name,type,area,price,sharing,gender,amenities,sqft,lat,lng,station,airport,road)
               VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)""",
            SEED,
        )
    conn.commit()
    conn.close()


if __name__ == "__main__":
    init_db()
    print("Database ready:", DB_PATH)