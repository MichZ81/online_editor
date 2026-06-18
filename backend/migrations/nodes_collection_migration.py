import json
import logging

id = "nodes_collection_migration"


def _normalize_node(node):
    if isinstance(node, str):
        try:
            return json.loads(node)
        except json.JSONDecodeError:
            return node
    return node


def migrate(db):
    users = db.editor.users.find()
    projects_collection = db.editor.projects

    migrated_nodes_count = 0
    processed_users_count = 0

    projects_collection.create_index("userId")

    for user in users:
        processed_users_count += 1

        if "nodes" not in user.keys() or len(user["nodes"]) == 0:
            continue

        nodes = user["nodes"]
        normalized_nodes = [_normalize_node(node) for node in nodes]

        # Rebuild all nodes for the user to keep migration idempotent.
        projects_collection.delete_many({"userId": user["_id"]})

        user_nodes = []
        for node in normalized_nodes:
            user_nodes.append(
                {
                    "node": node,
                    "userId": user["_id"]
                }
            )

        if len(user_nodes) > 0:
            projects_collection.insert_many(user_nodes)
            migrated_nodes_count += len(user_nodes)

    logging.warning(
        "nodes_collection_migration done. Processed users: %s, migrated nodes: %s",
        processed_users_count,
        migrated_nodes_count
    )

    # TODO(CHE-67): remove users.nodes after node-by-id API is implemented.
    db.editor.migrations.insert_one({"migration": id})
