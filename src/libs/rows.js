/**
 Tiquettes - Générateur d'étiquettes pour tableaux et armoires électriques
 Copyright (C) 2024-2026 Christophe LEMOINE

 This program is free software: you can redistribute it and/or modify
 it under the terms of the GNU Affero General Public License as published by
 the Free Software Foundation, either version 3 of the License, or
 (at your option) any later version.

 This program is distributed in the hope that it will be useful,
 but WITHOUT ANY WARRANTY; without even the implied warranty of
 MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 GNU Affero General Public License for more details.

 You should have received a copy of the GNU Affero General Public License
 along with this program.  If not, see <https://www.gnu.org/licenses/>.
 */

import { VITE_ROWS_MAX } from "./config";
import * as modules from "./modules";
import * as projects from "./projects";

/**
 * Retourne s'il est possible d'ajouter une rangée
 * @param {object} swb Données du projet
 * @returns True, il est possible d'ajouter une rangée, sinon, False
 */
export const addAllowed = (swb) => {
	return swb.rows.length < VITE_ROWS_MAX;
};

/**
 * Ajoute une nouvelle rangée
 * @param {object} swb Données du projet
 * @param {int} rowIndex Index de la rangée
 * @returns Les données du tableau électrique modifiées
 */
export const add = (swb, rowIndex) => {
	const rows = swb.rows;
	if (rows.length >= VITE_ROWS_MAX) return false;

	const newRow = projects.createNewRows(swb.stepsPerRows, 1);
	rows.splice(rowIndex, 0, ...newRow);

	return modules.autoCorrect({ ...swb, rows });
};

/**
 * Retourne s'il est possible de supprimer une rangée
 * @param {object} swb Données du projet
 * @returns True, il est possible de supprimer une rangée, sinon, False
 */
export const removeAllowed = (swb) => {
	return swb.rows.length > 1;
};

/**
 * Supprime une rangée
 * @param {object} swb Données du projet
 * @param {int} rowIndex Index de la rangée à supprimer
 * @returns Les données du tableau électrique modifiées
 */
export const remove = (swb, rowIndex) => {
	const rows = swb.rows;
	rows.splice(rowIndex, 1);

	return modules.autoCorrect({ ...swb, rows });
};

/**
 * Indique si c'est la dernière rangée
 * @param {object} swb Données du projet
 * @param {int} rowIndex Index de la rangée
 * @returns True, c'est la dernière rangée, sinon, False
 */
export const isLast = (swb, rowIndex) => {
	return rowIndex >= swb.rows.length - 1;
};

/**
 * Déplace une rangée
 * @param {object} swb Données du projet
 * @param {int} rowIndex Index de la rangée à déplacer
 * @param {int} toRowIndex nouvel index
 * @returns Les données du tableau électrique modifiées
 */
export const switchAction = (swb, rowIndex, toRowIndex) => {
	const rows = swb.rows;
	const r = rows[rowIndex];
	rows[rowIndex] = rows[toRowIndex];
	rows[toRowIndex] = r;

	return modules.autoCorrect({ ...swb, rows });
};
