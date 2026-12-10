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

import { cloneElement, useEffect, useMemo, useState } from "react";
import { getTrueModulePosition } from "../libs/modules";
import * as themes from "../libs/themes";

function ModuleExtended({
	switchboard,
	item,
	style,
	isDemo,
	canPaste,
	onEdit,
	onEditSymbol,
	theme,
	rowPosition,
	modulePosition,
	hasClipboard,
	onTop = false,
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

	const brandingTheme = useMemo(() => {
		const t = themes.findThemeByName(theme?.name ?? null) ?? null;
		return {
			brandingColor: t?.brandingColor ?? null,
			brandingBackground: t?.brandingBackground ?? null,
		};
	}, [theme]);

	const [themedModule, setThemedModule] = useState(null);
	const [beforeUpdate, setBeforeUpdate] = useState(null);
	const [currentTheme, setCurrentTheme] = useState(theme);
	const [themeUpdated, setThemeUpdated] = useState(false);
	useEffect(() => {
		setCurrentTheme((old) => {
			if (JSON.stringify(old) !== JSON.stringify(theme)) {
				setThemeUpdated(true);
				return theme;
			}

			return old;
		});
	}, [theme]);

	useEffect(() => {
		const update = JSON.stringify(item);

		const applyTheme = (Content) => {
			setThemedModule(() => {
				setBeforeUpdate(update);

				return Content ? (
					<Content
						item={item}
						switchboard={switchboard}
						theme={currentTheme?.name ?? null}
					/>
				) : null;
			});
		};

		const themeImport = () => {
			import(`./ModuleExtended_${item.func}.jsx`)
				.then((selectedTheme) => applyTheme(selectedTheme.default))
				.catch(() => {
					import(`./ModuleExtended_default.jsx`)
						.then((selectedTheme) => applyTheme(selectedTheme.default))
						.catch((err) => {
							console.error(
								`Unable to load default module extended theme. Error: ${err}`,
							);
						});
				});
		};

		if (themeUpdated || beforeUpdate !== update) {
			if (themeUpdated) setThemeUpdated(false);
			themeImport();
		}
	}, [beforeUpdate, item, style, currentTheme, themeUpdated, canPaste]);

	return (
		!isDemo && (
			<div
				className={`module-schema_container ${onTop ? "top" : ""}`.trim()}
				style={{
					"--schema-container-branding": brandingTheme.brandingColor,
					"--schema-container-branding-bg": brandingTheme.brandingBackground,
					pointerEvents: hasClipboard ? "none" : null,
					filter: hasClipboard ? "opacity(0.2)" : null,
					order: onTop ? 1 : 2,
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
					{!item.free && themedModule && cloneElement(themedModule, {})}
				</div>
			</div>
		)
	);
}

export default ModuleExtended;
