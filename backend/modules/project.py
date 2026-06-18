from bson import ObjectId


class Project:
    def __init__(self, db):
        self.db = db

    def read_projects_by_user_id(self, user_id):
        object_user_id = ObjectId(user_id)
        projects_cursor = self.db.editor.projects.find({"userId": object_user_id})

        projects = []
        for project_doc in projects_cursor:
            projects.append(
                {
                    "id": str(project_doc.get("_id")),
                    "userId": str(project_doc.get("userId")),
                    "node": project_doc.get("node")
                }
            )

        return projects

    def read_project_by_id(self, project_id, user_id):
        project_doc = self.db.editor.projects.find_one(
            {
                "_id": ObjectId(project_id),
                "userId": ObjectId(user_id)
            }
        )

        if project_doc is None:
            return None

        return {
            "id": str(project_doc.get("_id")),
            "userId": str(project_doc.get("userId")),
            "node": project_doc.get("node")
        }

    def set_project_node(self, project_id, user_id, node):
        update_result = self.db.editor.projects.update_one(
            {
                "_id": ObjectId(project_id),
                "userId": ObjectId(user_id)
            },
            {"$set": {"node": node}}
        )

        return update_result.matched_count > 0

    def create_project(self, user_id):
        project_doc = {
            "userId": ObjectId(user_id),
            "node": None
        }

        inserted = self.db.editor.projects.insert_one(project_doc)
        return str(inserted.inserted_id)
