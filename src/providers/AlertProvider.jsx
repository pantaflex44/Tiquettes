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
import AlertContext from "./AlertContext";

export default function AlertProvider({ children }) {
	const [opened, setOpened] = useState(false);
	const [details, setDetails] = useState(null);

	const show = (title, message, important = false, withOverflow = true) => {
		setOpened(false);

		const m = message.trim();
		if (m === "") {
			setDetails(null);
			return;
		}

		setDetails({
			important: important === true,
			title: title ? title.trim() : null,
			message: m,
			withOverflow: withOverflow === true,
		});

		setOpened(true);
	};

	return (
		<AlertContext.Provider
			value={{
				show,
				opened,
			}}
		>
			{children}
			{opened && (
				<Popup
					popupClassName={"alert"}
					style={{
						marginTop: !details?.title ? null : "2rem",
						marginBottom: !details?.title ? null : "2rem",
					}}
					title={details?.title ?? ""}
					showOkButton={true}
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
				>
					{details?.message ?? ""}
				</Popup>
			)}
		</AlertContext.Provider>
	);
}
