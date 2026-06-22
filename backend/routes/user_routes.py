from flask import Blueprint, request, jsonify
from modules.user import User
from flask_jwt_extended import create_access_token, create_refresh_token
from flask_jwt_extended import get_jwt_identity, get_jwt
from modules.personal_data_consent import PERSONAL_DATA_CONSENT_FILENAME, PERSONAL_DATA_CONSENT_VERSION
from datetime import datetime
from datetime import timezone
from flask_jwt_extended import jwt_required
from flask_jwt_extended.exceptions import NoAuthorizationError
from bson.errors import InvalidId
from modules.database import get_mongo, mongo_jwt_blocklist

def serialize_user_public(user_doc):
    return {
        "avatar": user_doc.get("avatar", ""),
        "email": user_doc.get("email", ""),
        "login": user_doc.get("login", ""),
        "name": user_doc.get("name", ""),
        "surname": user_doc.get("surname", "")
    }

def build_personal_data_consent():
    return {
        "accepted": True,
        "acceptedAt": datetime.now(timezone.utc).isoformat(),
        "document": PERSONAL_DATA_CONSENT_FILENAME,
        "version": PERSONAL_DATA_CONSENT_VERSION
    }


def build_user_public_update(data):
    allowed_fields = ("avatar", "email", "login", "name", "surname")
    return {
        field: data[field]
        for field in allowed_fields
        if field in data
    }

def revoke_jti(jti):
    blocklist = mongo_jwt_blocklist()
    blocklist_doc = blocklist.find_one()
    if blocklist_doc is None:
        blocklist.insert_one({"blocked": [jti]})
        return

    blocklist.update_one({"_id": blocklist_doc["_id"]}, {"$addToSet": {"blocked": jti}})


user_routes = Blueprint("user_routes", __name__)

@user_routes.route("/user/login", methods=["POST"])
def login():
    data = request.get_json();
    mongo = get_mongo()
    user = User(mongo);
    userData = user.read_user_data(data["email"], data["password"])
    if userData == 401:
        return jsonify(error = userData, text=str(userData)), userData
    
    access_token = create_access_token(identity = userData["_id"])
    refresh_token = create_refresh_token(identity = userData["_id"])
    response = jsonify({
        **serialize_user_public(userData),
        "access_token": access_token,
        "refresh_token": refresh_token
    })

    return response

@user_routes.route("/user/refresh", methods=["POST"])
@jwt_required(refresh=True)
def refresh():
    current_user = get_jwt_identity()
    current_jti = get_jwt()["jti"]
    revoke_jti(current_jti)

    new_access_token = create_access_token(identity=current_user)
    new_refresh_token = create_refresh_token(identity=current_user)
    return jsonify(access_token=new_access_token, refresh_token=new_refresh_token), 200

@user_routes.route("/user/sign-in", methods=["PUT"])
def sign_in():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify(error=400, text="Invalid request body"), 400

    if data.get("personalDataConsentAccepted") is not True:
        return jsonify(error=400, text="Personal data consent is required"), 400

    data.pop("personalDataConsentAccepted", None)
    data["personalDataConsent"] = build_personal_data_consent()

    mongo = get_mongo()
    user = User(mongo);
    userData = user.read_user_data(data["email"], data["password"])
    if userData == 401:
        data.setdefault("avatar", "")
        user.create_user_data(data)
        return jsonify(), 200
    
    return jsonify(error = 409, text = str(409)), 409

@user_routes.route("/user/get_user_data", methods=["GET"])
@jwt_required()
def get_user_data():
    try:
        mongo = get_mongo()
        user = User(mongo)
        current_user = get_jwt_identity()
        founded_user = user.read_user_data_by_id(current_user)
        if founded_user == 401:
            raise NoAuthorizationError
        
        return jsonify(serialize_user_public(founded_user))
    except NoAuthorizationError:
        return jsonify(error = founded_user, text=str(founded_user)), founded_user
    
    except Exception:
        return jsonify(error = "Unhandled error"), 500

@user_routes.route("/user/update_user_data", methods=["PUT"])
@jwt_required()
def update_user_data():
    try:
        data = request.get_json(silent=True)
        if not isinstance(data, dict):
            return jsonify(error=400, text="Invalid request body"), 400

        update = build_user_public_update(data)
        if len(update) == 0:
            return jsonify(error=400, text="No supported user fields to update"), 400

        mongo = get_mongo()
        user = User(mongo)
        current_user = get_jwt_identity()
        updated_user = user.update_user_data(current_user, update)
        if updated_user == 401:
            raise NoAuthorizationError

        return jsonify(serialize_user_public(updated_user)), 200
    except NoAuthorizationError:
        return jsonify(error=401, text=str(401)), 401
    except InvalidId:
        return jsonify(error=400, text="Invalid user id"), 400
    except Exception:
        return jsonify(error="Unhandled error"), 500

@user_routes.route("/user/logout", methods=["DELETE"])
@jwt_required()
def logout():
    jti = get_jwt()["jti"]
    revoke_jti(jti)
    return jsonify(msg="Access token revoked"), 200
