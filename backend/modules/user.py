from hmac import compare_digest
import json

from bson import ObjectId


class User:
    login: str
    password: str
    name: str
    surname: str
    email: str
    avatar: str

    def __init__(self, db):
        self.db = db

    def __get_users_list__(self):
        return self.db.users

    def check_password(self, password, saved_password):
        return compare_digest(password, saved_password)

    def read_user_data(self, login, password):
        user = self.db.editor.users.find_one({"email": login, "password": password})
        if (user is None):
            return 401
        return user

    def read_user_data_by_id(self, id):
        user = self.db.editor.users.find_one({"_id": ObjectId(id)})
        if (user is None):
            return 401
        return user

    def delete_user_data(self, login, password):
        user = self.db.users.find_one({"login": login}, {"password": password})
        if (user is None):
            return "204"
        self.db.users.delete_one({"login": login}, {"password": password})
        return "200"

    def create_user_data(self, user):
        if "avatar" not in user:
            user["avatar"] = ""
        self.db.editor.users.insert_one(user)
        return 200

    def update_user_data(self, user_id, update):
        update_result = self.db.editor.users.update_one(
            {"_id": ObjectId(user_id)},
            {"$set": update}
        )

        if update_result.matched_count == 0:
            return 401

        return self.read_user_data_by_id(user_id)

    def __normalize_node__(self, node):
        if isinstance(node, str):
            try:
                return json.loads(node)
            except json.JSONDecodeError:
                return node
        return node

    def get_node(self, founded_user):
        node_doc = self.db.editor.nodes.find_one({"userId": founded_user["_id"]}, sort=[("_id", 1)])
        if node_doc is not None:
            return node_doc.get("node")

        # TODO(CHE-67): remove users.nodes fallback after node-by-id API is implemented.
        if "nodes" not in founded_user.keys() or len(founded_user["nodes"]) == 0:
            return None

        # TODO(CHE-67): temporary behavior for multiple nodes returns only the first one.
        return self.__normalize_node__(founded_user["nodes"][0])

    def set_node(self, user_id, node):
        normalized_node = self.__normalize_node__(node)
        object_user_id = ObjectId(user_id)

        self.db.editor.nodes.update_one(
            {"userId": object_user_id},
            {"$set": {"node": normalized_node, "userId": object_user_id}},
            upsert=True
        )

        # TODO(CHE-67): remove duplication in users.nodes after node-by-id API is implemented.
        self.db.editor.users.update_one({"_id": object_user_id}, {"$set": {"nodes": [node]}})

    def __del__(self):
        self.db = None
