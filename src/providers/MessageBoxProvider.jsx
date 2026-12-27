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

import { useState } from "react";
import Popup from "../components/Popup";
import MessageBoxContext from "./MessageBoxContext";

export default function MessageBoxProvider({ children }) {
	const [opened, setOpened] = useState(false);
	const [details, setDetails] = useState(null);

	const show = (
		title,
		message,
		actions = null,
		important = false,
		withOverflow = true,
	) => {
		setOpened(false);

		const m = message.trim();
		if (m === "") {
			setDetails(null);
			return;
		}

		const a = Array.isArray(actions)
			? actions
					.map((i, n) => {
						const keys = Object.keys(i);
						if (!keys.includes("text") || !keys.includes("callback"))
							return null;

						const t = `${i.text}`.trim();
						if (t === "") return null;

						let c = i.callback;
						if (!c)
							c = () => {
								setOpened(false);
								setDetails(null);
							};
						if (typeof c !== "function") return null;

						const o = keys.includes("order") ? parseInt(i.order, 10) : n;

						const h = keys.includes("highlight") ? i.highlight === true : false;
						let s = keys.includes("style") ? i.style : null;
						if (h) {
							s = {
								...s,
								color: "var(--primary-color)",
								borderColor: "var(--primary-color)",
							};
						}

						const b = {
							text: t,
							callback: () => {
								c();
								setOpened(false);
								setDetails(null);
							},
							style: s,
						};

						return { text: t, callBack: c, order: o, button: b };
					})
					.filter((i) => i !== null)
					.sort((a, b) => {
						if (a.order < b.order) return -1;
						if (a.order > b.order) return 1;
						return 0;
					})
			: [];

		setDetails({
			important: important === true,
			title: title ? title.trim() : null,
			message: m,
			actions: a,
			withOverflow: withOverflow === true,
		});

		setOpened(true);
	};

	return (
		<MessageBoxContext.Provider
			value={{
				show,
				opened,
			}}
		>
			{children}
			{opened && (
				<Popup
					id="messagebox_popup"
					popupClassName={"alert"}
					style={{
						marginTop: !details?.title ? null : "2rem",
						marginBottom: !details?.title ? null : "2rem",
					}}
					title={details?.title ?? ""}
					showOkButton={
						!Array.isArray(details?.actions) ||
						(details?.actions ?? []).length === 0
					}
					onOk={() => {
						setOpened(false);
						setDetails(null);
					}}
					showCloseButton={true}
					showCancelButton={false}
					onCancel={() => {
						setOpened(false);
						setDetails(null);
					}}
					showTitleBox={details?.title}
					important={details?.important ?? false}
					withOverflow={details?.withOverflow ?? true}
					additionalButtons={(details?.actions ?? []).map((a) => a.button)}
					additionalButtonsPosition="end"
				>
					{details?.message ?? ""}
				</Popup>
			)}
		</MessageBoxContext.Provider>
	);
}
