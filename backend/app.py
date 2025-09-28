import os
import sqlite3
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS

app = Flask(__name__, static_folder='../frontend')
CORS(app)

banco = os.path.join(os.path.dirname(__file__), 'banco.db')

conn = sqlite3.connect(banco)
c = conn.cursor()
c.execute('''CREATE TABLE IF NOT EXISTS gastos
            (id INTEGER PRIMARY KEY AUTOINCREMENT,
             descricao TEXT,
             valor REAL,
             categoria TEXT,
             sub TEXT,
             data TEXT)''')
conn.commit()
conn.close()

@app.route('/get')
def get_gastos():
    conn = sqlite3.connect(banco)
    c = conn.cursor()
    c.execute('SELECT * FROM gastos')
    gastos = c.fetchall()
    conn.close()
    lista = [{'id':g[0],'descricao':g[1],'valor':g[2],'categoria':g[3],'sub':g[4],'data':g[5]} for g in gastos]
    return jsonify(lista)

@app.route('/add', methods=['POST'])
def add_gasto():
    data = request.json
    conn = sqlite3.connect(banco)
    c = conn.cursor()
    c.execute('INSERT INTO gastos (descricao,valor,categoria,sub,data) VALUES (?,?,?,?,?)',
              (data['descricao'],data['valor'],data['categoria'],data['sub'],data['data']))
    conn.commit()
    conn.close()
    return jsonify({'status':'ok'})

@app.route('/update/<int:id>', methods=['PUT'])
def update_gasto(id):
    data = request.json
    conn = sqlite3.connect(banco)
    c = conn.cursor()
    c.execute('UPDATE gastos SET descricao=?, valor=?, categoria=?, sub=?, data=? WHERE id=?',
              (data['descricao'], data['valor'], data['categoria'], data['sub'], data['data'], id))
    conn.commit()
    conn.close()
    return jsonify({'status':'ok'})

@app.route('/delete/<int:id>', methods=['DELETE'])
def delete_gasto(id):
    conn = sqlite3.connect(banco)
    c = conn.cursor()
    c.execute('DELETE FROM gastos WHERE id=?',(id,))
    conn.commit()
    conn.close()
    return jsonify({'status':'ok'})

@app.route('/')
def index():
    return send_from_directory('../frontend', 'index.html')

@app.route('/<path:path>')
def static_files(path):
    return send_from_directory('../frontend', path)

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5000))
    app.run(host='0.0.0.0', port=port)
