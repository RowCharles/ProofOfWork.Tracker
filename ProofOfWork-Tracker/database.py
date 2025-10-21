import os
from datetime import datetime
from sqlalchemy import create_engine, Column, Integer, String, Float, DateTime, Index
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker

DATABASE_URL = os.environ.get("DATABASE_URL")
if not DATABASE_URL:
    raise ValueError("DATABASE_URL environment variable not set")

engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

class BestShare(Base):
    __tablename__ = "bestshare"
    
    id = Column(Integer, primary_key=True)
    address = Column(String, index=True)
    value = Column(Float)
    ts = Column(DateTime, default=datetime.utcnow)

def init_db():
    Base.metadata.create_all(bind=engine)

def get_db():
    db = SessionLocal()
    try:
        return db
    finally:
        pass

def get_last_best_share(address):
    db = SessionLocal()
    try:
        return db.query(BestShare).filter(
            BestShare.address == address
        ).order_by(BestShare.value.desc()).first()
    finally:
        db.close()

def save_best_share(address, value):
    db = SessionLocal()
    try:
        new_best = BestShare(address=address, value=value, ts=datetime.utcnow())
        db.add(new_best)
        db.commit()
        return True
    except Exception as e:
        db.rollback()
        print(f"Error saving best share: {e}")
        return False
    finally:
        db.close()

def get_best_share_history(address, limit=50):
    db = SessionLocal()
    try:
        shares = db.query(BestShare).filter(
            BestShare.address == address
        ).order_by(BestShare.ts.asc()).limit(limit).all()
        return [{"value": s.value, "ts": s.ts.isoformat()} for s in shares]
    finally:
        db.close()
