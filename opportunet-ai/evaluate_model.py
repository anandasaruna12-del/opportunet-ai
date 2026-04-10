import os
import sqlite3
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score, confusion_matrix

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(BASE_DIR, "opportunet.db")

conn = sqlite3.connect(DB_PATH)
cursor = conn.cursor()

cursor.execute("""
SELECT predicted, actual
FROM evaluation_logs
""")

rows = cursor.fetchall()
conn.close()

if not rows:
    print("No data yet. Use the app first.")
    exit()

y_pred = [r[0] for r in rows]
y_true = [r[1] for r in rows]

accuracy = accuracy_score(y_true, y_pred)
precision = precision_score(y_true, y_pred, zero_division=0)
recall = recall_score(y_true, y_pred, zero_division=0)
f1 = f1_score(y_true, y_pred, zero_division=0)

print("\n===== REAL-TIME METRICS =====")
print(f"Accuracy : {accuracy:.3f}")
print(f"Precision: {precision:.3f}")
print(f"Recall   : {recall:.3f}")
print(f"F1-Score : {f1:.3f}")

print("\nConfusion Matrix [TN FP | FN TP]:")
print(confusion_matrix(y_true, y_pred))
