import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
    MapContainer,
    TileLayer,
    Marker,
    Popup,
    useMap,
    useMapEvents,
} from 'react-leaflet';
import MarkerClusterGroup from 'react-leaflet-cluster';
import L from 'leaflet';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import type { Place } from '../types';

const defaultIcon = new L.Icon({
    iconUrl: markerIcon,
    iconRetinaUrl: markerIcon2x,
    shadowUrl: markerShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41],
});

const selectedIcon = new L.Icon({
    iconUrl: markerIcon,
    iconRetinaUrl: markerIcon2x,
    shadowUrl: markerShadow,
    iconSize: [30, 48],
    iconAnchor: [15, 48],
    popupAnchor: [1, -40],
    shadowSize: [48, 48],
    className: 'selected-marker',
});

type Bounds = {
    south: number;
    west: number;
    north: number;
    east: number;
};

type ContextMenuState = {
    lat: number;
    lng: number;
    x: number;
    y: number;
};

type Props = {
    places: Place[];
    selectedID: number | null;
    canAdd: boolean;
    onSelect: (id: number) => void;
    onBoundsChange: (bounds: Bounds) => void;
    onAddPlaceHere: (lat: number, lng: number) => void;
};

function BoundsWatcher({
    onBoundsChange,
}: {
    onBoundsChange: (bounds: Bounds) => void;
}) {
    const map = useMap();

    useEffect(() => {
        const emit = () => {
            const b = map.getBounds();
            onBoundsChange({
                south: b.getSouth(),
                west: b.getWest(),
                north: b.getNorth(),
                east: b.getEast(),
            });
        };
        emit();
        map.on('moveend', emit);
        map.on('zoomend', emit);
        return () => {
            map.off('moveend', emit);
            map.off('zoomend', emit);
        };
    }, [map, onBoundsChange]);

    return null;
}

/** Only listens for map events — menu UI is rendered outside MapContainer. */
function MapContextMenuBridge({
    onOpen,
    onClose,
}: {
    onOpen: (menu: ContextMenuState) => void;
    onClose: () => void;
}) {
    useMapEvents({
        contextmenu(e) {
            L.DomEvent.preventDefault(e.originalEvent);
            onOpen({
                lat: e.latlng.lat,
                lng: e.latlng.lng,
                x: e.originalEvent.clientX,
                y: e.originalEvent.clientY,
            });
        },
        click() {
            onClose();
        },
        dragstart() {
            onClose();
        },
        zoomstart() {
            onClose();
        },
    });
    return null;
}

function FocusSelected({ place }: { place: Place | null }) {
    const map = useMap();

    useEffect(() => {
        if (!place) return;
        map.panTo([place.Latitude, place.Longitude], { animate: true });
    }, [map, place]);

    return null;
}

function SelectableMarker({
    place,
    selected,
    onSelect,
}: {
    place: Place;
    selected: boolean;
    onSelect: (id: number) => void;
}) {
    const markerRef = useRef<L.Marker | null>(null);
    const eventHandlers = useMemo(
        () => ({
            click: () => onSelect(place.ID),
        }),
        [onSelect, place.ID],
    );

    useEffect(() => {
        const marker = markerRef.current;
        if (!marker) return;
        if (selected) marker.openPopup();
        else marker.closePopup();
    }, [selected]);

    return (
        <Marker
            ref={markerRef}
            position={[place.Latitude, place.Longitude]}
            icon={selected ? selectedIcon : defaultIcon}
            eventHandlers={eventHandlers}
            zIndexOffset={selected ? 1000 : 0}
        >
            <Popup>
                <strong>{place.Name}</strong>
                <br />
                {place.Latitude.toFixed(4)}, {place.Longitude.toFixed(4)}
            </Popup>
        </Marker>
    );
}

const PlacesMap = ({
    places,
    selectedID,
    canAdd,
    onSelect,
    onBoundsChange,
    onAddPlaceHere,
}: Props) => {
    const [menu, setMenu] = useState<ContextMenuState | null>(null);
    const selectedPlace =
        places.find((p) => Number(p.ID) === Number(selectedID)) ?? null;

    const chooseAddHere = (lat: number, lng: number) => {
        onAddPlaceHere(lat, lng);
        setMenu(null);
    };

    return (
        <>
            <MapContainer
                className="places-map"
                center={[62.59, 29.77]}
                zoom={13}
                scrollWheelZoom
            >
                <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <BoundsWatcher onBoundsChange={onBoundsChange} />
                <MapContextMenuBridge
                    onOpen={setMenu}
                    onClose={() => setMenu(null)}
                />
                <FocusSelected place={selectedPlace} />
                <MarkerClusterGroup
                    chunkedLoading
                    showCoverageOnHover={false}
                    maxClusterRadius={50}
                    spiderfyOnMaxZoom
                >
                    {places.map((p) => (
                        <SelectableMarker
                            key={p.ID}
                            place={p}
                            selected={Number(p.ID) === Number(selectedID)}
                            onSelect={onSelect}
                        />
                    ))}
                </MarkerClusterGroup>
            </MapContainer>

            {menu &&
                createPortal(
                    <div
                        className="map-context-menu"
                        style={{ left: menu.x, top: menu.y }}
                        role="menu"
                        onMouseDown={(e) => {
                            // Keep Leaflet from treating this as a map click
                            e.preventDefault();
                            e.stopPropagation();
                        }}
                    >
                        {canAdd ? (
                            <button
                                type="button"
                                className="map-context-menu__item"
                                onMouseDown={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    chooseAddHere(menu.lat, menu.lng);
                                }}
                            >
                                Add place here
                            </button>
                        ) : (
                            <div className="map-context-menu__item map-context-menu__item--muted">
                                Log in to add a place
                            </div>
                        )}
                        <div className="map-context-menu__coords">
                            {menu.lat.toFixed(5)}, {menu.lng.toFixed(5)}
                        </div>
                    </div>,
                    document.body,
                )}
        </>
    );
};

export default PlacesMap;
