from flask_sqlalchemy import SQLAlchemy
from datetime import datetime

db = SQLAlchemy()

class WeatherRecord(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    city = db.Column(db.String(128))
    country = db.Column(db.String(10))
    lat = db.Column(db.Float)
    lon = db.Column(db.Float)
    temp = db.Column(db.Float)
    humidity = db.Column(db.Integer)
    weather = db.Column(db.String(256))
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)

    def __repr__(self):
        return f"<WeatherRecord {self.city} {self.timestamp}>"
