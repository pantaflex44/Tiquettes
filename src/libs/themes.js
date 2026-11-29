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

import themesList from "../themes.json" with { type: "json" };

export const defaultTheme = themesList.filter((t) => t.default)[0];

/**
 * Trouve les paramètres d'un thème par son nom
 * @param {string} name Nom du thème
 * @param {boolean} all True, retourne tous les thèmes trouvés, sinon, False, pour retourner que le premier thème trouvé
 * @returns Thème(s) trouvé(s)
 */
export const findThemeByName = (name, all = false) => {
	const found = themesList.filter((t) => t.name === name);
	return all ? found : found.length > 0 ? found[0] : null;
};

export const getThemeOfFirstModuleFound = (swb = null) => {
	if (!swb) return defaultTheme;

	const rows = swb?.rows ?? [];

	let themeFound = null;
	for (const r of rows) {
		for (const m of r) {
			if (!m.free) {
				themeFound = m.theme;
				break;
			}
		}
		if (themeFound) break;
	}
	return themeFound ?? defaultTheme;
};

export const themeEngineCompatibility = (swb) => {
	let theme = swb?.theme;
	if (!theme) theme = getThemeOfFirstModuleFound(swb);

	if (!(theme?.name ?? "").startsWith("custom|")) {
		theme = {
			...theme,
			name: `custom|${theme.name}`,
		};
	}
	const td = theme?.data;
	if (!td) {
		theme = {
			...theme,
			data: themesList.filter((t) => t.name === theme?.name)[0]?.data,
		};
	}
	return theme;
};
