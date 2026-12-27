import { cloneElement, useEffect, useState } from "react";

export default function DragMove({ children, element }) {
	const [isDragging, setIsDragging] = useState(false);

	const [translate, setTranslate] = useState({
		x: 0,
		y: 0,
	});

	const handlePointerDown = (e) => {
		setIsDragging(true);
	};

	const handlePointerUp = (e) => {
		setIsDragging(false);
	};

	const handlePointerMove = (e) => {
		if (isDragging) {
			setTranslate({
				x: translate.x + e.movementX,
				y: translate.y + e.movementY,
			});
		}
	};

	useEffect(() => {
		window.addEventListener("pointerup", handlePointerUp);

		const elmt = document.getElementById(element);
		if (elmt) {
			const w = parseInt(elmt.style.width.replace(/\D/g, ""), 10);
			setTranslate({
				x: w / 2,
				y: 0,
			});
		}

		return () => {
			window.removeEventListener("pointerup", handlePointerUp);
		};
	}, []);

	useEffect(() => {
		const elmt = document.getElementById(element);
		if (elmt && isDragging) {
			const w = parseInt(elmt.style.width.replace(/\D/g, ""), 10);
			elmt.style.transform = `translateX(${translate.x - w}px) translateY(${translate.y}px)`;
		}
	}, [translate]);

	return cloneElement(children, {
		onPointerDown: handlePointerDown,
		onPointerMove: handlePointerMove,
		className: `${children.props.className} ${isDragging ? "dragging" : "notdragging"}`,
	});
}
