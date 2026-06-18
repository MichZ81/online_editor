from flask import Blueprint, send_from_directory, current_app
import os
from modules.personal_data_consent import PERSONAL_DATA_CONSENT_FILENAME
document_send = Blueprint('personal_data_consent_download', __name__)

@document_send.route("/documents/personal-data-consent", methods=["GET"])
def download_personal_data_consent():
    return send_from_directory(
        os.path.join(current_app.root_path, "storage", "documents"),
        PERSONAL_DATA_CONSENT_FILENAME,
        as_attachment=True,
        download_name=PERSONAL_DATA_CONSENT_FILENAME,
        mimetype="application/pdf"
    )