import sqlite3
conn = sqlite3.connect('instance/campus_navigator.db')
cur = conn.cursor()

cur.execute("SELECT name FROM sqlite_master WHERE type='table'")
tables = [r[0] for r in cur.fetchall()]
print('TABLES:', tables)
for t in tables:
    cur.execute(f'SELECT * FROM {t}')
    rows = cur.fetchall()
    cur.execute(f'PRAGMA table_info({t})')
    cols = [c[1] for c in cur.fetchall()]
    print(f'\n--- {t} ({cols}) ---')
    for r in rows[:20]:
        print(r)
        
conn.close()
