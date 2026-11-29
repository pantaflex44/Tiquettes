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

import { autoCorrect } from "./modules";

/**
 * Supprime une liste de sources depuis leur identifiant dans les données d'un tableau électrique
 * @param {object} swb Données du tableau électrique
 * @param {array} sourcesIds Liste des identifiants des sources à supprimer
 * @returns Les données du tableau électrique modifiées
 */
export const remove = (swb, sourcesIds) => {
	if (!Array.isArray(sourcesIds)) return;

	const rows = swb.rows.map((row) => {
		const r = row.map((module) => {
			let mm = { ...module };

			if (sourcesIds.includes(mm.srcId ?? "")) {
				mm = { ...mm, srcId: null };
			}

			return mm;
		});

		return r;
	});

	return autoCorrect({ ...swb, rows });
};
