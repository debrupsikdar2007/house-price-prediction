"""StayFinder ML training.

For each property type (Flat (rent), Flat (buy), PG, Mess) this script:
  1. loads data/housing.csv (or creates a sample dataset if it is missing),
  2. trains three models: Linear Regression, Random Forest, Gradient Boosting,
  3. compares them on unseen test data (MAE and R2),
  4. keeps the best model (highest R2) and saves everything to model.pkl.

Real CSV columns: area, type, sqft, bedrooms, distance, furnishing, price
  - price is in rupees (per month for rent/PG/Mess, total rupees for Flat (buy))
  - type is one of: Flat (rent), Flat (buy), PG, Mess
"""
import os

import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import GradientBoostingRegressor, RandomForestRegressor
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error, r2_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder

CSV_PATH = "data/housing.csv"
AREAS = {"Salt Lake": 1.35, "Jadavpur": 1.1, "Dum Dum": 1.0, "Howrah": 0.9, "Barasat": 0.8, "Kalyani": 0.7}
FURN = {"Unfurnished": 1.0, "Semi-furnished": 1.1, "Furnished": 1.25}

FLAT_FEATURES = ["area", "furnishing", "sqft", "bedrooms", "distance"]
ROOM_FEATURES = ["area", "furnishing", "distance"]  # PG/mess price does not depend on flat size
FEATURES = {"Flat (rent)": FLAT_FEATURES, "Flat (buy)": FLAT_FEATURES, "PG": ROOM_FEATURES, "Mess": ROOM_FEATURES}


def candidates():
    return {
        "Linear Regression": LinearRegression(),
        "Random Forest": RandomForestRegressor(n_estimators=200, random_state=42),
        "Gradient Boosting": GradientBoostingRegressor(random_state=42),
    }


def make_sample_dataset(n_per_type=1500, seed=42):
    """Sample data so the project runs end to end. Replace with a real CSV when you have one."""
    rng = np.random.default_rng(seed)
    frames = []
    for ptype in FEATURES:
        df = pd.DataFrame({
            "area": rng.choice(list(AREAS), n_per_type),
            "type": ptype,
            "sqft": rng.integers(300, 2200, n_per_type),
            "bedrooms": rng.integers(1, 5, n_per_type),
            "distance": rng.uniform(0.1, 8, n_per_type).round(1),
            "furnishing": rng.choice(list(FURN), n_per_type),
        })
        rate = df["area"].map(AREAS)
        furn = df["furnishing"].map(FURN)
        near = np.maximum(0.8, 1.1 - df["distance"] * 0.05)
        if ptype == "Flat (rent)":
            base = df["sqft"] * 16 * rate * furn * near + df["bedrooms"] * 500
        elif ptype == "Flat (buy)":
            base = df["sqft"] * 4200 * rate * furn * near
        elif ptype == "PG":
            base = 5500 * rate * furn * near
        else:
            base = 3500 * rate * furn * near
        df["price"] = (base * rng.normal(1, 0.08, n_per_type)).round()
        frames.append(df)
    return pd.concat(frames, ignore_index=True)


def main():
    if os.path.exists(CSV_PATH):
        data = pd.read_csv(CSV_PATH)
        print("Loaded", CSV_PATH)
    else:
        os.makedirs("data", exist_ok=True)
        data = make_sample_dataset()
        data.to_csv(CSV_PATH, index=False)
        print("Created sample dataset:", CSV_PATH)

    data = data.dropna().drop_duplicates()
    saved = {}

    for ptype, feats in FEATURES.items():
        subset = data[data["type"] == ptype]
        if len(subset) < 50:
            print(f"\n{ptype}: skipped, only {len(subset)} rows")
            continue

        X_train, X_test, y_train, y_test = train_test_split(
            subset[feats], subset["price"], test_size=0.2, random_state=42)

        print(f"\n{ptype}")
        best = None
        for name, model in candidates().items():
            pipe = Pipeline([
                ("prep", ColumnTransformer(
                    [("cat", OneHotEncoder(handle_unknown="ignore"), ["area", "furnishing"])],
                    remainder="passthrough")),
                ("model", model),
            ])
            pipe.fit(X_train, y_train)
            pred = pipe.predict(X_test)
            mae, r2 = mean_absolute_error(y_test, pred), r2_score(y_test, pred)
            print(f"  {name:18s} MAE: Rs {mae:>12,.0f}   R2: {r2:.3f}")
            if best is None or r2 > best["r2"]:
                best = {"name": name, "pipeline": pipe, "r2": r2, "mae": mae}

        print(f"  -> best: {best['name']}")
        saved[ptype] = {"pipeline": best["pipeline"], "features": feats,
                        "model_name": best["name"], "r2": round(best["r2"], 3), "mae": round(best["mae"])}

    joblib.dump(saved, "model.pkl")
    print("\nSaved model.pkl")


if __name__ == "__main__":
    main()