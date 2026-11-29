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

import { useMemo } from "react";
import { VITE_APP_BASE } from "../libs/config";
import LazyImage from "./LazyImage";

export default function SchemaDescription({ module }) {
	const infos = useMemo(() => {
		const icon = module.icon;
		const text = module.text ?? "";
		const wire = module.wire ?? "";
		const pole = module.pole ?? "";

		return { text, icon, wire, pole };
	}, [module]);

	return (
		/*<div className="schemaItemLast">*/
		<>
			<div className="schemaItemLastWire">
				{infos.wire ? `${infos.wire} mm²` : ""}
			</div>
			{infos.icon && (
				<div className="schemaItemLastIconContainer" title={infos.text}>
					<LazyImage
						alt="Pictogramme"
						width={24}
						height={24}
						src={`${VITE_APP_BASE}${infos.icon}`}
						className="schemaItemLastIcon"
					/>
				</div>
			)}
			<div className="schemaItemLastText">{infos.text}</div>
		</>
		/*</div>*/
	);
}
