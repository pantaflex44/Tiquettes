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
import { getTrueModulePosition } from "../libs/modules";
import schemaFunctions from "../schema_functions.json" with { type: "json" };

function ModuleExtended({
	switchboard,
	item,
	style,
	isDemo,
	canPaste,
	onEdit,
	onEditSymbol,
	currentTheme,
	rowPosition,
	modulePosition,
	hasClipboard,
}) {
	const tmp = useMemo(
		() => getTrueModulePosition(switchboard, rowPosition, modulePosition),
		[switchboard, rowPosition, modulePosition],
	);
	const isFirst = useMemo(() => (isDemo ? false : tmp === 1), [isDemo, tmp]);
	const isLast = useMemo(
		() => (isDemo ? false : tmp === (switchboard?.stepsPerRows ?? 0)),
		[isDemo, tmp],
	);

	return (
		!isDemo && (
			<div
				className={`module-schema_container`.trim()}
				style={{
					"--schema-container-branding": currentTheme.brandingColor ?? null,
					"--schema-container-branding-bg":
						currentTheme.brandingBackground ?? null,
					pointerEvents: hasClipboard ? "none" : null,
					filter: hasClipboard ? "opacity(0.2)" : null,
				}}
			>
				<div
					className={`module-schema_bk ${isFirst ? "first" : ""} ${isLast ? "last" : ""}`.trim()}
				></div>
				<div
					className={`module-schema noprint half-${item.half} ${item.free ? "free" : ""} ${hasClipboard ? "disabled" : ""}`.trim()}
					style={{
						"--sw": `calc((${style["--sw"]} * ${item.span}) + ((1px * ${item.span})  - 1px))`,
						width: `calc(100% - (${item.half === "none" ? (modulePosition === 1 ? "1px" : "0px") : `calc(${style["--sw"]} / 2)`}) - 1px)`,
						minWidth: `calc(100% - (${item.half === "none" ? (modulePosition === 1 ? "1px" : "0px") : `calc(${style["--sw"]} / 2)`}) - 1px)`,
						maxWidth: `calc(100% - (${item.half === "none" ? (modulePosition === 1 ? "1px" : "0px") : `calc(${style["--sw"]} / 2)`}) - 1px)`,
						marginLeft:
							item.half === "left"
								? `calc((${style["--sw"]} / 2) - 1px)`
								: modulePosition === 1
									? "0px"
									: "-1px",
						marginRight:
							item.half === "right"
								? `calc((${style["--sw"]} / 2) - 1px)`
								: "0px",
						cursor: "pointer",
					}}
					onClick={() => {
						if (canPaste) {
							onPaste(item);
						} else if (item.free) {
							onEdit(item);
						} else if (!item.free && onEditSymbol && !hasClipboard) {
							onEditSymbol(item);
						}
					}}
				>
					{!item.free && (
						<>
							<div className={`module-schema_cmd  ${item.func}`.trim()}></div>
							<div className="module-schema_text">
								<b>{item.id}</b>
								<br />
								{schemaFunctions[item?.func]?.hasCrb && `${item.crb}`}{" "}
								{schemaFunctions[item?.func]?.hasCurrent && `${item.current}`}
								<br />
								{schemaFunctions[item?.func]?.hasType && `${item.sensibility}`}{" "}
								{schemaFunctions[item?.func]?.hasType && `Type ${item.type}`}
							</div>
						</>
					)}
				</div>
			</div>
		)
	);
}

export default ModuleExtended;
