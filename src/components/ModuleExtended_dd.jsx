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

import schemaFunctions from "../schema_functions.json" with { type: "json" };

function ModuleExtended_dd({ item }) {
	const style = {
		"module-schema_cmd": {
			position: "absolute",
			width: "12mm",
			height: "20mm",
			left: "3mm",
			bottom: "4mm",
			backgroundColor: "#fff",
			border: "1px solid darkgray",
			borderRadius: "5px",
			zIndex: "8",
			boxSizing: "content-box",
		},
		"module-schema_cmd_a": {
			position: "absolute",
			width: "10mm",
			height: "3.5mm",
			left: "1mm",
			top: "0.8mm",
			backgroundColor: "var(--schema-container-branding)",
			borderRadius: "3px",
			zIndex: 9,
			boxSizing: "content-box",
			fontSize: "55%",
			textAlign: "center",
			color: "#fff",
			fontWeight: "bold",
			paddingTop: "0.5mm",
		},
		"module-schema_cmd_b": {
			position: "absolute",
			width: "10mm",
			height: "8mm",
			left: "1mm",
			bottom: "1mm",
			backgroundColor: "#555",
			borderRadius: "3px",
			zIndex: "9",
			boxSizing: "content-box",
			clipPath:
				"polygon(0 0, 100% 0, 100% 75%, 65% 75%, 65% 100%, 35% 100%, 35% 75%, 0 75%)",
			transform: "rotate(180deg)",
		},
		"module-schema_text": {
			fontSize: "2.7mm",
			fontWeight: 500,
			position: "absolute",
			top: "6mm",
			left: "0",
			width: "100%",
			maxWidth: "100%",
			overflowX: "hidden",
			textAlign: "center",
			lineHeight: "1.3",
		},
	};

	return (
		<>
			<div style={{ ...style["module-schema_cmd"] }}>
				<div style={{ ...style["module-schema_cmd_a"] }}>OFF</div>
				<div style={{ ...style["module-schema_cmd_b"] }}></div>
			</div>
			<div style={{ ...style["module-schema_text"] }}>
				<b>{item.id}</b>
				<br />
				{schemaFunctions[item?.func]?.hasCrb && `${item.crb}`}{" "}
				{schemaFunctions[item?.func]?.hasCurrent && `${item.current}`}
				<br />
				{schemaFunctions[item?.func]?.hasType && `${item.sensibility}`}{" "}
				{schemaFunctions[item?.func]?.hasType && `Type ${item.type}`}
			</div>
		</>
	);
}

export default ModuleExtended_dd;
