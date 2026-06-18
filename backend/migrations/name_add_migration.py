import json
import logging

id = 'name_add_migration'

def migrate(db):
    users = db.editor.users.find()

    for user in users:
        logging.warning('Migrate for user: %s', user["email"])
        if ("nodes" not in user.keys()):
            continue

        nodes = user["nodes"]

        updatedNodes = []
        for node in nodes:
            real_node = json.loads(node)

            layers = real_node["children"]
            for layer in layers:
                objects = layer["children"]
                for object in objects:
                    if ("name" in object["attrs"].keys()):
                        continue

                    object["attrs"]["name"] = "object"

            updatedNodes.append(json.dumps(real_node))

        db.editor.users.update_one({"email": user["email"]}, {"$set": {"nodes": updatedNodes}})
    
    db.editor.migrations.insert_one({"migration": id})