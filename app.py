import os
import requests
from flask import Flask, render_template, request, jsonify
from flask_sqlalchemy import SQLAlchemy
from dotenv import load_dotenv

# ----------------- ENV & APP INIT -----------------
load_dotenv()
API_KEY = os.getenv("OPENWEATHER_API_KEY")

app = Flask(__name__)
app.config['SQLALCHEMY_DATABASE_URI'] = os.getenv("DATABASE_URL", "sqlite:///weather_history.db")
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['SECRET_KEY'] = os.getenv("SECRET_KEY", "devsecret")

db = SQLAlchemy(app)

# ----------------- MODELS -----------------
class SearchHistory(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    city = db.Column(db.String(100), nullable=False)

class FavoriteCity(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    city = db.Column(db.String(100), unique=True, nullable=False)

with app.app_context():
    db.create_all()

# ----------------- ROUTES -----------------
@app.route('/')
def index():
    return render_template('index.html')

# Weather by city
@app.route('/api/weather', methods=['POST'])
def api_weather():
    payload = request.get_json()
    city = payload.get('city', '').strip()
    if not city:
        return jsonify({"error": "City required"}), 400

    # Save history
    history = SearchHistory(city=city)
    db.session.add(history)
    db.session.commit()

    # Current weather
    url_current = "https://api.openweathermap.org/data/2.5/weather"
    params_current = {"q": city, "units": "metric", "appid": API_KEY}
    r1 = requests.get(url_current, params=params_current, timeout=10)
    if r1.status_code != 200:
        return jsonify({"error": "City not found or API error"}), r1.status_code
    current_data = r1.json()

    # Forecast (5-day, 3h interval)
    url_forecast = "https://api.openweathermap.org/data/2.5/forecast"
    params_forecast = {"q": city, "units": "metric", "appid": API_KEY}
    r2 = requests.get(url_forecast, params=params_forecast, timeout=10)
    r2.raise_for_status()
    forecast_data = r2.json()

    result = {
        "city": current_data["name"],
        "country": current_data["sys"]["country"],
        "lat": current_data["coord"]["lat"],
        "lon": current_data["coord"]["lon"],
        "current": {
            "temp": current_data["main"]["temp"],
            "humidity": current_data["main"]["humidity"],
            "wind_speed": current_data["wind"]["speed"],
            "weather": current_data["weather"][0]["description"],
            "icon": current_data["weather"][0]["icon"]
        },
        "forecast": []   # 👈 ab daily ki jagah forecast
    }

    added_dates = set()
    for item in forecast_data["list"]:
        dt_txt = item["dt_txt"]
        date = dt_txt.split(" ")[0]
        if date not in added_dates and "12:00:00" in dt_txt:
            result["forecast"].append({
                "day": date,
                "temp": item["main"]["temp"],
                "humidity": item["main"]["humidity"],
                "wind": item["wind"]["speed"],
                "weather": item["weather"][0]["description"],
                "icon": item["weather"][0]["icon"]
            })
            added_dates.add(date)

    return jsonify(result)

# Favorites
@app.route('/api/favorite', methods=['POST'])
def add_favorite():
    payload = request.get_json()
    city = payload.get("city", "").strip()
    if not city:
        return jsonify({"error": "City required"}), 400

    existing = FavoriteCity.query.filter_by(city=city).first()
    if existing:
        return jsonify({"message": "Already in favorites"})

    fav = FavoriteCity(city=city)
    db.session.add(fav)
    db.session.commit()
    return jsonify({"message": f"{city} added to favorites"})

@app.route('/api/favorites')
def get_favorites():
    cities = FavoriteCity.query.order_by(FavoriteCity.id.desc()).all()
    return jsonify([c.city for c in cities])

# History
@app.route('/api/history')
def history():
    cities = SearchHistory.query.order_by(SearchHistory.id.desc()).limit(10).all()
    return jsonify([c.city for c in cities])

# ----------------- MAIN -----------------
if __name__ == '__main__':
    app.run(debug=True)
