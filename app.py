"""Flask backend for StayFinder.

Routes
  GET  /                 -> website
  GET  /api/properties   -> all properties from SQLite (optional ?type=PG&area=Salt Lake)
  POST /api/enquiry      -> saves an enquiry in SQLite
  POST /predict          -> price prediction from the trained model
"""
import os
import re

import joblib 
import pandas as pd
from flask import Flask, jsonify, render_template, request

from database import get_db, init_db

app = Flask(__name__)

AREAS = {"Salt Lake", "Jadavpur", "Dum Dum", "Howrah", "Barasat", "Kalyani"}
FURNISHING = {"Unfurnished", "Semi-furnished", "Furnished"}
PHONE_RE = re.compile(r"^[6-9]\d{9}$")

MODELS = joblib.load("model.pkl") if os.path.exists("model.pkl") else None


def error(message, code=400):
    return jsonify({"error": message}), code


@app.route("/")
def home():
    return render_template("index.html")


@app.route("/api/properties")
def properties():
    query, params = "SELECT * FROM properties WHERE 1=1", []
    for field in ("type", "area"):
        value = request.args.get(field)
        if value:
            query += f" AND {field} = ?"
            params.append(value)

    conn = get_db()
    rows = conn.execute(query, params).fetchall()
    conn.close()

    result = []
    for r in rows:
        item = dict(r)
        item["amenities"] = [a for a in item["amenities"].split(",") if a]
        result.append(item)
    return jsonify(result)


@app.route("/api/enquiry", methods=["POST"])
def enquiry():
    data = request.get_json(silent=True) or {}
    name = str(data.get("name", "")).strip()
    phone = str(data.get("phone", "")).strip()
    message = str(data.get("message", "")).strip()
    property_id = data.get("property_id")

    if not name:
        return error("Name is required.")
    if not PHONE_RE.match(phone):
        return error("Enter a valid 10-digit mobile number.")

    conn = get_db()
    conn.execute(
        "INSERT INTO enquiries (property_id, name, phone, message) VALUES (?,?,?,?)",
        (property_id, name, phone, message),
    )
    conn.commit()
    conn.close()
    return jsonify({"ok": True})


@app.route("/predict", methods=["POST"])
def predict():
    if MODELS is None:
        return error("Model not trained yet. Run: python train_model.py", 503)

    d = request.get_json(silent=True) or {}
    ptype = d.get("type")
    if ptype not in MODELS:
        return error("Unknown property type.")
    if d.get("area") not in AREAS:
        return error("Unknown area.")
    if d.get("furnishing") not in FURNISHING:
        return error("Unknown furnishing option.")

    try:
        row = {
            "area": d["area"],
            "furnishing": d["furnishing"],
            "sqft": float(d.get("sqft") or 0),
            "bedrooms": int(d.get("bedrooms") or 1),
            "distance": float(d.get("distance") or 0),
        }
    except (TypeError, ValueError):
        return error("Size, bedrooms and distance must be numbers.")

    if ptype.startswith("Flat") and row["sqft"] < 50:
        return error("Size must be at least 50 sq ft.")

    entry = MODELS[ptype]
    X = pd.DataFrame([row])[entry["features"]]
    value = float(entry["pipeline"].predict(X)[0])

    # Frontend expects lakh for "Flat (buy)", rupees per month for the rest
    price = round(value / 100000) if ptype == "Flat (buy)" else int(round(value, -2))
    return jsonify({"price": price, "model": entry["model_name"], "r2": entry["r2"]})


init_db()

if __name__ == "__main__":
    app.run(debug=True)