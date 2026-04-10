import sqlite3

conn = sqlite3.connect("opportunet.db")
cursor = conn.cursor()

cursor.execute("""
CREATE TABLE IF NOT EXISTS evaluation_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_email TEXT,
    item_id TEXT,
    predicted INTEGER,
    actual INTEGER
)
""")

conn.commit()
conn.close()

print("evaluation_logs table created successfully")
