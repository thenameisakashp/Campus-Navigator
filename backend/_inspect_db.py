import sqlite3
for p in ['campus_navigator.db', 'instance/campus_navigator.db']:
    print('---', p)
    con = sqlite3.connect(p)
    cur = con.cursor()
    tables = [r[0] for r in cur.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()]
    print('TABLES:', tables)
    con.close()
