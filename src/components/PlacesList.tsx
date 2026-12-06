import { useEffect, useRef } from 'react';
import Button from 'react-bootstrap/Button';
import ButtonGroup from 'react-bootstrap/ButtonGroup';
import ListGroup from 'react-bootstrap/ListGroup';
import type { AuthUser, Place } from '../types';

type Props = {
    places: Place[];
    selectedID: number | null;
    user: AuthUser | null;
    onSelect: (id: number) => void;
    onEdit: (place: Place) => void;
    onDelete: (place: Place) => void;
};

const PlacesList = ({
    places,
    selectedID,
    user,
    onSelect,
    onEdit,
    onDelete,
}: Props) => {
    const itemRefs = useRef<Map<number, HTMLElement>>(new Map());

    useEffect(() => {
        if (selectedID == null) return;
        const el = itemRefs.current.get(selectedID);
        el?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }, [selectedID, places]);

    if (places.length === 0) {
        return (
            <p className="text-muted mb-0 small">
                No places in the current map view.
            </p>
        );
    }

    return (
        <ListGroup className="places-list">
            {places.map((p) => {
                const isOwner =
                    user != null && Number(user.ID) === Number(p.UserID);
                const selected = Number(p.ID) === Number(selectedID);
                return (
                    <ListGroup.Item
                        key={p.ID}
                        action
                        active={selected}
                        onClick={() => onSelect(p.ID)}
                        className="d-flex flex-column gap-1"
                        ref={(node) => {
                            if (node) itemRefs.current.set(p.ID, node);
                            else itemRefs.current.delete(p.ID);
                        }}
                    >
                        <div className="d-flex justify-content-between align-items-start gap-2">
                            <span className="fw-semibold">{p.Name}</span>
                            {isOwner && (
                                <ButtonGroup
                                    size="sm"
                                    onClick={(e) => e.stopPropagation()}
                                >
                                    <Button
                                        variant={selected ? 'light' : 'outline-primary'}
                                        onClick={() => onEdit(p)}
                                        title="Edit this place in the form above"
                                    >
                                        Edit
                                    </Button>
                                    <Button
                                        variant={selected ? 'light' : 'outline-danger'}
                                        onClick={() => onDelete(p)}
                                    >
                                        Delete
                                    </Button>
                                </ButtonGroup>
                            )}
                        </div>
                        <small className={selected ? '' : 'text-muted'}>
                            {p.Latitude.toFixed(4)}, {p.Longitude.toFixed(4)}
                        </small>
                    </ListGroup.Item>
                );
            })}
        </ListGroup>
    );
};

export default PlacesList;
