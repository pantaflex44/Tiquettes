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

import { statsPush } from "../../public/api/stats";

export const sendChoice = (
	choiceName,
	keys = [],
	unique = false,
	uniqueChoices = [],
	setUniqueChoices = null,
) => {
	if (!setUniqueChoices) return;

	const ks = keys
		.map((k) => (typeof k === "string" ? k.trim() : `${k}`))
		.filter((k) => k !== null);

	if (ks.length === 0) return;

	if (unique && !uniqueChoices.includes(choiceName)) {
		setUniqueChoices((old) => [...old, choiceName]);
		statsPush("choice", choiceName, ks);
	}

	if (!unique) statsPush("choice", choiceName, ks);
};
