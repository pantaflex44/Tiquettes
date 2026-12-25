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

import { VITE_ALLOWED_MODULES, VITE_DEFAULT_ID, VITE_ROWS_MAX } from "./config";
import * as modules from "./modules";
import * as projects from "./projects";

/**
 * Retourne le nom de la rangée en fonction de sa position
 * @param {int} count Nombre de rangées à retourner
 * @returns Le nom de la rangée
 */
export const rowNamesFor = (swb, count) => {
	const names = [...(swb.rowNames ?? [])];
	while (names.length < count) names.push("");
	return names.slice(0, count);
};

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

	const rowNames = rowNamesFor(swb, rows.length - 1);
	rowNames.splice(rowIndex, 0, "");

	return modules.autoCorrect({ ...swb, rows, rowNames });
};

/**
 * Renomme une rangée
 * @param {int} rowIndex Index de la rangée
 * @param {string} name Nom de la rangée
 */
export const rename = (swb, rowIndex, name) => {
	const names = [...(swb.rowNames ?? [])];
	while (names.length < swb.rows.length) names.push("");
	names[rowIndex] = name;
	return { ...swb, rowNames: names.slice(0, swb.rows.length) };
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
	const rowNames = rowNamesFor(swb, rows.length);
	rows.splice(rowIndex, 1);

	return modules.autoCorrect({ ...swb, rows, rowNames });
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

	const rowNames = rowNamesFor(swb, rows.length);
	const n = rowNames[rowIndex];
	rowNames[rowIndex] = rowNames[toRowIndex];
	rowNames[toRowIndex] = n;

	return modules.autoCorrect({ ...swb, rows, rowNames });
};

/**
 * Retourne le nombre d'emplacements utilisés pour la rangée désirée
 * @param {object} swb Données du projet
 * @param {int} rowIndex Index de la rangée à déplacer
 * @returns Nombre d'emplacements utilisés
 */
export const getOccupedSpaceCount = (swb, rowIndex) => {
	const rows = swb.rows;
	const row = rows[rowIndex];
	const length = row
		.map((m) => (m.free ? 0 : m.span))
		.reduce((ps, a) => ps + a, 0);
	return length;
};

/**
 * Retourne le nombre d'emplacements utilisés pour la rangée désirée
 * @param {object} swb Données du projet
 * @param {int} rowIndex Index de la rangée à déplacer
 * @returns Nombre d'emplacements utilisés
 */
export const getRowOccupedSpaceCount = (row) => {
	const length = row
		.map((m) => (m.free ? 0 : m.span))
		.reduce((ps, a) => ps + a, 0);
	return length;
};

/**
 * Indique les tailles d'enveloppes adaptées au projet en cours
 * @param {object} swb Données du projet
 * @returns Informations par rangées
 */
export const sizeInfos = (swb) => {
	const allowedModules = VITE_ALLOWED_MODULES.sort((a, b) => a - b);
	let minimumRequiredSizeGlobal = allowedModules[0];

	const rs = swb.rows.map((_row, i) => {
		const length = rows.getOccupedSpaceCount(swb, i);
		const lastUsedPlaceIndex = getLastUsedSpaceIndex(swb, i);
		const minimumRequiredSize =
			VITE_ALLOWED_MODULES.map((s) => [s, s >= lastUsedPlaceIndex + 1])
				.filter((a) => a[1] === true)
				.map((a) => a[0])
				.sort((a, b) => a - b)
				.shift() ?? VITE_ALLOWED_MODULES[0];
		if (minimumRequiredSize > minimumRequiredSizeGlobal)
			minimumRequiredSizeGlobal = minimumRequiredSize;

		return {
			length,
			lastUsedPlaceIndex,
			minimumRequiredSize,
		};
	});

	const allowedSizes = allowedModules.filter(
		(s) => s >= minimumRequiredSizeGlobal,
	);

	return {
		rows: rs,
		minimumRequiredSize: minimumRequiredSizeGlobal,
		allowedModules,
		allowedSizes,
	};
};

/**
 * Vérifie si une taille d'enveloppe est adaptée au projet en cours
 * @param {object} swb Données du projet
 * @param {int} wantedSize Taille désirée
 * @returns True, la taille souhaitée est adaptée, sinon, False
 */
export const sizeAllowed = (swb, wantedSize) => {
	const allowedModules = VITE_ALLOWED_MODULES.sort((a, b) => a - b);
	let minimumRequiredSizeGlobal = allowedModules[0];

	swb.rows.forEach((_row, i) => {
		const lastUsedPlaceIndex = modules.getLastUsedSpaceIndex(swb, i);
		const minimumRequiredSize =
			VITE_ALLOWED_MODULES.map((s) => [s, s >= lastUsedPlaceIndex + 1])
				.filter((a) => a[1] === true)
				.map((a) => a[0])
				.sort((a, b) => a - b)
				.shift() ?? VITE_ALLOWED_MODULES[0];
		if (minimumRequiredSize > minimumRequiredSizeGlobal)
			minimumRequiredSizeGlobal = minimumRequiredSize;
	});

	const allowedSizes = allowedModules.filter(
		(s) => s >= minimumRequiredSizeGlobal,
	);

	return allowedSizes.includes(wantedSize);
};

export const resize = (swb, wantedSize) => {
	if (!sizeAllowed(swb, wantedSize)) return swb;

	let error = false;
	const rs = [...swb.rows];

	for (let i = 0; i < rs.length; i++) {
		const lastUsedPlaceIndex = modules.getLastUsedSpaceIndex(swb, i);
		if (wantedSize < lastUsedPlaceIndex) {
			error = true;
			break;
		}

		if (wantedSize > swb.stepsPerRows) {
			rs[i].push(
				...Array(wantedSize - swb.stepsPerRows)
					.fill({ ...projects.defaultModule })
					.map((q, j) => ({
						...q,
						id: `+${VITE_DEFAULT_ID}${j + 1}`,
					})),
			);
		}

		if (wantedSize < swb.stepsPerRows) {
			rs[i] = rs[i].slice(0, rs[i].length - (swb.stepsPerRows - wantedSize));
		}
	}

	if (error) return swb;

	return { ...swb, stepsPerRows: wantedSize, rows: rs };
};
