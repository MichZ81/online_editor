"""Модуль для циклического запуска миграций."""

import logging
import os
# Импортируем glob для нахождения файлов в папке.
from glob import glob

class runner:
    def __init__(self, db):
        logging.warning('Starting migration runner init.')
        self.db = db
        # Папка, в которой находятся файлы.
        self.folder = 'migrations'

        # Рабочая директория проекта.
        self.filedir = os.getcwd()

        self.files = glob(fr'{self.filedir}/{self.folder}/*.py')
        logging.warning('Ending migration runner init.')

    def run(self):
        logging.warning('Starting migration process')
        # Импорт миграций в цикле.
        if len(self.files) == 0:
            logging.warning('No migrations founded or wrong migrations path')
            return

        for file in self.files:
            try:
                code_in_file = open(file, 'r', encoding='utf8').read()
                exec(code_in_file, globals()) 
                migration = self.db.editor.migrations.find_one({"migration": id})

                if migration is not None:
                    continue
                
                migrate(self.db)
            except SyntaxError:
                logging.error('Syntax error')

            finally:
                logging.warning('Migration finished')
