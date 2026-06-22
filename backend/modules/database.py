import os
from urllib.parse import quote_plus
from dotenv import load_dotenv
from flask import current_app
from pymongo import MongoClient

# Функция подключения к базе данных mongodb.
def connect():
    load_dotenv()
    MONGO_INITDB_ROOT_USERNAME = quote_plus(os.getenv('MONGO_INITDB_ROOT_USERNAME'))
    MONGO_INITDB_ROOT_PASSWORD = quote_plus(os.getenv('MONGO_INITDB_ROOT_PASSWORD'))
    MONGO_INITDB_HOST = quote_plus(os.getenv('MONGO_INITDB_HOST'))
    MONGO_INITDB_PORT = quote_plus(os.getenv('MONGO_INITDB_PORT'))
    MONGO_INITDB_DB_NAME = quote_plus(os.getenv('MONGO_INITDB_DB_NAME'))
    db = MongoClient('mongodb://%s:%s@%s:%s/%s?authMechanism=DEFAULT&authSource=admin' % 
                        (
                            MONGO_INITDB_ROOT_USERNAME, 
                            MONGO_INITDB_ROOT_PASSWORD, 
                            MONGO_INITDB_HOST, 
                            MONGO_INITDB_PORT,
                            MONGO_INITDB_DB_NAME
                        ))
    return db

def get_mongo():
    return current_app.config["mongo"]

def mongo_jwt_blocklist():
    return get_mongo().editor.blocklist

def is_jti_blocked(jti):
    blocklist_doc = mongo_jwt_blocklist().find_one()
    if blocklist_doc is None:
        return False

    blocked = blocklist_doc.get("blocked", [])
    return jti in blocked
