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
import { VITE_APP_BASE } from "../libs/config.js";
import Color, { hexToRgb } from "../others/color.js";
import Solver from "../others/colorSolver.js";
import LazyImage from "./LazyImage.jsx";

function CustomTheme({ item, data, style }) {
	const shown = useMemo(
		() => ({
			id: (data?.id?.shown ?? true) === true,
			icon: (data?.icon?.shown ?? true) === true,
			text: (data?.text?.shown ?? true) === true,
		}),
		[data],
	);
	const shownCount = useMemo(
		() =>
			[shown.id ? 1 : 0, shown.icon ? 1 : 0, shown.text ? 1 : 0].reduce(
				(acc, cur) => acc + cur,
				0,
			),
		[shown],
	);

	const positions = useMemo(() => {
		let idPosition = data?.id?.position ?? "top";
		let iconPosition = data?.icon?.position ?? "middle";
		let textPosition = data?.text?.position ?? "bottom";
		if (
			idPosition !== "top" &&
			idPosition !== "middle" &&
			idPosition !== "bottom"
		)
			idPosition = "top";
		if (
			iconPosition !== "top" &&
			iconPosition !== "middle" &&
			iconPosition !== "bottom"
		)
			iconPosition = "middle";
		if (
			textPosition !== "top" &&
			textPosition !== "middle" &&
			textPosition !== "bottom"
		)
			textPosition = "bottom";

		const idOrder =
			idPosition === "bottom" ? 2 : idPosition === "middle" ? 1 : 0;
		const iconOrder =
			iconPosition === "bottom" ? 2 : iconPosition === "middle" ? 1 : 0;
		const textOrder =
			textPosition === "bottom" ? 2 : textPosition === "middle" ? 1 : 0;

		let pos = Object.entries({ id: idOrder, icon: iconOrder, text: textOrder });
		pos.sort((a, b) => (a[1] < b[1] ? -1 : 1));
		pos = Object.fromEntries(
			pos
				.map((obj) => (shown[obj[0]] === true ? obj[0] : null))
				.filter((key) => key !== null)
				.map((obj, idx) => [obj, { order: idx }]),
		);

		if (!pos.id) pos = { ...pos, id: { display: "none" } };
		if (!pos.icon) pos = { ...pos, icon: { display: "none" } };
		if (!pos.text) pos = { ...pos, text: { display: "none" } };

		return pos;
	}, [data, shown]);

	const colors = useMemo(
		() => ({
			bg: {
				id: data?.id?.bgcolorUseGrp === true && item.grp && item.grp !== "",
				icon: data?.icon?.bgcolorUseGrp === true && item.grp && item.grp !== "",
				text: data?.text?.bgcolorUseGrp === true && item.grp && item.grp !== "",
			},
			fg: {
				id: data?.id?.fgcolorUseGrp === true && item.grp && item.grp !== "",
				icon: data?.icon?.fgcolorUseGrp === true && item.grp && item.grp !== "",
				text: data?.text?.fgcolorUseGrp === true && item.grp && item.grp !== "",
			},
		}),
		[data, item],
	);

	const iconColor = useMemo(() => {
		try {
			const rgb = hexToRgb(
				colors.fg.icon ? item.grp : (data?.icon?.color ?? "#000000"),
			);
			if (rgb.length === 3) {
				const color = new Color(rgb[0], rgb[1], rgb[2]);
				const solver = new Solver(color);
				const result = solver.solve();
				return result.value;
			}
			return "initial";
		} catch {
			return "initial";
		}
	}, [data]);

	const idLineCount = useMemo(() => {
		try {
			const lineCount = parseInt(data?.id?.lineCount ?? "1", 10);
			if (lineCount < 1) return 1;
			return lineCount;
		} catch {
			return 1;
		}
	}, [data]);

	const textLineCount = useMemo(() => {
		try {
			const lineCount = parseInt(data?.text?.lineCount ?? "1", 10);
			if (lineCount < 1) return 1;
			return lineCount;
		} catch {
			return 1;
		}
	}, [data]);

	const useNamedFunction = useMemo(() => {
		const ret = (data?.icon?.type ?? "icon") === "text";
		return ret;
	}, [data]);

	const isInvisible = useMemo(() => {
		return (item.icon ?? "").trim().toLowerCase().includes("invisible");
	}, [item]);

	const styles = useMemo(
		() => ({
			id: {
				...positions.id,
				width:
					(data?.id?.displayMode ?? "H") === "V"
						? "calc(100% + 8mm)"
						: "calc(100% - 2mm)",
				height: "max-content",
				padding: "1mm",
				paddingTop: positions.id.order === 0 ? "2mm" : "1mm",
				paddingBottom: positions.id.order === shownCount - 1 ? "2mm" : "1mm",
				flex: data?.id?.fullHeight === true ? 1 : "initial",
				backgroundColor: colors.bg.id
					? item.grp
					: (data?.id?.backgroundColor ?? "transparent"),
				display: "flex",
				flexDirection: "row",
				flexWrap: "nowrap",
				justifyContent: "center",
				alignItems: "center",
			},
			idContent: {
				"--idlh": "1.2em",
				"--idnbl": idLineCount,
				margin: 0,
				padding: 0,
				display: "-webkit-box",
				WebkitLineClamp: "var(--idnbl)",
				WebkitBoxOrient: "vertical",
				/*"-webkit-line-clamp": "var(--idnbl)",
			"-webkit-box-orient": "vertical",*/
				overflow: "hidden",
				lineHeight: "var(--idlh)",
				height: "calc(var(--idlh) * var(--idnbl))",
				textAlign: data?.id?.horizontalAlignment ?? "center",
				fontSize: data?.id?.fontSize ?? "2.4mm",
				fontWeight: data?.id?.fontWeight ?? "bold",
				fontStyle: data?.id?.fontStyle ?? "normal",
				fontFamily: data?.id?.fontFamily ?? "sans-serif",
				color: colors.fg.id ? item.grp : (data?.id?.color ?? "#000000"),
				backgroundColor: colors.bg.id
					? item.grp
					: (data?.id?.backgroundColor ?? "transparent"),
				width: "100%",
				transform:
					(data?.id?.displayMode ?? "H") === "V" ? "rotate(-90deg)" : "none",
			},
			idInvisibleContent: {
				"--idlh": "1.2em",
				"--idnbl": 6,
				margin: 0,
				padding: 0,
				display: "-webkit-box",
				WebkitLineClamp: "var(--idnbl)",
				WebkitBoxOrient: "vertical",
				overflow: "hidden",
				lineHeight: "var(--idlh)",
				height: "calc(var(--idlh) * var(--idnbl))",
				textAlign: "center",
				fontSize: "2.5mm",
				fontWeight: "bold",
				fontStyle: "normal",
				fontFamily: "sans-serif",
				color: "#000000",
				backgroundColor: "transparent",
				width: "100%",
				transform:
					(data?.id?.displayMode ?? "H") === "V" ? "rotate(-90deg)" : "none",
			},
			icon: {
				...positions.icon,
				width: "calc(100% - 2mm)",
				height: `calc(((${style["--h"]} * ${((data?.icon?.sizePercent ?? 50) * (data?.icon?.type === "text" ? 0.08 : 0.15)) / 100 + (data?.icon?.type === "text" ? 0.08 : 0.15)})) )`, // min 0.15 max 0.30
				padding: "1mm",
				paddingTop: positions.icon.order === 0 ? "2mm" : "1mm",
				paddingBottom: positions.icon.order === shownCount - 1 ? "2mm" : "1mm",
				flex: data?.icon?.fullHeight === true ? 1 : "initial",
				display: "flex",
				flexDirection: "row",
				flexWrap: "nowrap",
				alignItems: "center",
				justifyContent: data?.icon?.horizontalAlignment ?? "center",
				backgroundColor: colors.bg.icon
					? item.grp
					: (data?.icon?.backgroundColor ?? "transparent"),
			},
			iconImg: {
				height: `calc(${style["--h"]} * ${((data?.icon?.sizePercent ?? 50) * 0.15) / 100 + 0.15})`, // min 0.15 max 0.30
				minHeight: `calc(${style["--h"]} * ${((data?.icon?.sizePercent ?? 50) * 0.15) / 100 + 0.15})`, // min 0.15 max 0.30
				maxHeight: `calc(${style["--h"]} * ${((data?.icon?.sizePercent ?? 50) * 0.15) / 100 + 0.15})`, // min 0.15 max 0.30
				width: `calc(${style["--h"]} * ${((data?.icon?.sizePercent ?? 50) * 0.15) / 100 + 0.15})`, // min 0.15 max 0.30
				aspectRatio: "auto",
				filter: iconColor,
			},
			iconImgDouble: {
				// aff. 2 pictos + repères angles
				maxWidth: `min(calc(${style["--h"]} * ${((data?.icon?.sizePercent ?? 50) * 0.15) / 100 + 0.15}), calc((100% - 2mm) / 2))`,
				minWidth: 0,
				flexShrink: 1,
				margin: "0 0.5mm",
				filter: iconColor,
			},
			iconText: {
				"--icontextlh": "1.1em",
				"--icontextnbl": 1,
				margin: 0,
				padding: 0,
				display: "-webkit-box",
				WebkitLineClamp: "var(--icontextnbl)",
				WebkitBoxOrient: "vertical",
				/*"-webkit-line-clamp": "var(--icontextnbl)",
			"-webkit-box-orient": "vertical",*/ /* Orientation vertical de la boite */
				overflow: "hidden",
				lineHeight: "var(--icontextlh)",
				height: "calc(var(--icontextlh) * var(--icontextnbl))",
				textAlign: data?.icon?.horizontalAlignment ?? "center",
				fontSize: `${((data?.icon?.sizePercent ?? 50) * 0.95) / 100}em`,
				fontWeight: "bold",
				fontStyle: "normal",
				fontFamily: "sans-serif",
				color: colors.fg.icon ? item.grp : (data?.icon?.color ?? "#000000"),
				width: "100%",
			},
			text: {
				...positions.text,
				width:
					(data?.text?.displayMode ?? "H") === "V"
						? "calc(100% + 8mm)"
						: "calc(100% - 2mm)",
				height: "max-content",
				padding: "1mm",
				paddingTop: positions.text.order === 0 ? "2mm" : "1mm",
				paddingBottom: positions.text.order === shownCount - 1 ? "2mm" : "1mm",
				flex: data?.text?.fullHeight === true ? 1 : "initial",
				backgroundColor: colors.bg.text
					? item.grp
					: (data?.text?.backgroundColor ?? "transparent"),
				display: "flex",
				flexDirection: "row",
				flexWrap: "nowrap",
				justifyContent: "center",
				alignItems: "center",
			},
			textContent: {
				"--textlh": "1.1em",
				"--textnbl": textLineCount,
				margin: 0,
				padding: 0,
				display: "-webkit-box",
				/*WebkitLineClamp: "var(--textnbl)",*/
				WebkitBoxOrient: "vertical",
				/*"-webkit-line-clamp": "var(--textnbl)",
				"-webkit-box-orient": "vertical",*/ /* Orientation vertical de la boite */
				overflow: "hidden",
				lineHeight: "var(--textlh)",
				height: "calc(var(--textlh) * var(--textnbl))",
				textAlign: data?.text?.horizontalAlignment ?? "center",
				fontSize: data?.text?.fontSize ?? "2.7mm",
				fontWeight: data?.text?.fontWeight ?? "bold",
				fontStyle: data?.text?.fontStyle ?? "normal",
				fontFamily: data?.text?.fontFamily ?? "sans-serif",
				color: colors.fg.text ? item.grp : (data?.text?.color ?? "#000000"),
				backgroundColor: colors.bg.text
					? item.grp
					: (data?.text?.backgroundColor ?? "transparent"),
				width: "100%",
				transform:
					(data?.text?.displayMode ?? "H") === "V" ? "rotate(-90deg)" : "none",
			},
		}),
		[data, positions, colors, style],
	);

	return (
		<>
			{!isInvisible &&
				item.geKeep === true &&
				// aff. 2 pictos + repères angles
				[
					{ top: 0, left: 0, v: "Top", h: "Right" },
					{ top: 0, right: 0, v: "Top", h: "Left" },
					{ bottom: 0, left: 0, v: "Bottom", h: "Right" },
					{ bottom: 0, right: 0, v: "Bottom", h: "Left" },
				].map(({ v, h, ...pos }) => (
					<div
						key={`gekeep_${v}_${h}`}
						style={{
							position: "absolute",
							...pos,
							width: 0,
							height: 0,
							[`border${v}`]: "3.5mm solid #000000",
							[`border${h}`]: "3.5mm solid transparent",
							zIndex: 2,
							pointerEvents: "none",
							printColorAdjust: "exact",
							WebkitPrintColorAdjust: "exact",
						}}
					/>
				))}

			{!isInvisible && shown.id && (
				<div
					style={styles.id}
					data-order={
						positions.id.order === 0
							? "top"
							: positions.id.order === shownCount - 1
								? "bottom"
								: "middle"
					}
				>
					<p style={styles.idContent}>{item.id}</p>
				</div>
			)}

			{isInvisible && (
				<div
					style={{ ...styles.id, ...styles.idInvisibleContent }}
					data-order={"top"}
				>
					<p>Espace invisible utilisé par {item.id}</p>
				</div>
			)}

			{!isInvisible && shown.icon && (
				<div
					style={styles.icon}
					data-order={
						positions.icon.order === 0
							? "top"
							: positions.icon.order === shownCount - 1
								? "bottom"
								: "middle"
					}
				>
					{useNamedFunction ? (
						<p style={styles.iconText}>{item.modtype ?? ""}</p>
					) : item.icon && item.icon2 ? (
						// aff. 2 pictos + repères angles
						<>
							{[item.icon, item.icon2].map((ic, idx) => (
								<LazyImage
									key={`${idx}_${ic}`}
									style={styles.iconImgDouble}
									src={`${VITE_APP_BASE}${ic}`}
									lazy={false}
									onlyInView={false}
									width={null}
									height={null}
								/>
							))}
						</>
					) : (
						<LazyImage
							style={styles.iconImg}
							src={`${VITE_APP_BASE}${item.icon ?? "swb_blank.svg"}`}
							lazy={false}
							onlyInView={false}
							width={null}
							height={null}
						/>
					)}
				</div>
			)}

			{!isInvisible && shown.text && (
				<div
					style={styles.text}
					data-order={
						positions.text.order === 0
							? "top"
							: positions.text.order === shownCount - 1
								? "bottom"
								: "middle"
					}
				>
					<p
						style={styles.textContent}
						dangerouslySetInnerHTML={{
							__html: item.text.replaceAll("\n", "<br />"),
						}}
					></p>
				</div>
			)}
		</>
	);
}

export default CustomTheme;
