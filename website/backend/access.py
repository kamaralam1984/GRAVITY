"""Object-level access checks (stop one logged-in user from reading another family's data by changing an id).

`caller` is whatever auth.require_token returned: a models.User or a models.AdminUser.
Admins may read everything; a user may read their own data and data of people in the same family.
"""
from fastapi import HTTPException
from sqlalchemy.orm import Session
import models


def _is_admin(caller) -> bool:
    return isinstance(caller, models.AdminUser) or getattr(caller, "role", None) in ("admin", "super_admin")


def _family_ids(db: Session, user_id: int) -> set:
    ids = {m.family_id for m in db.query(models.FamilyMember).filter(models.FamilyMember.user_id == user_id).all()}
    ids |= {f.id for f in db.query(models.Family).filter(models.Family.owner_id == user_id).all()}
    return ids


def assert_user_access(caller, user_id, db: Session) -> None:
    """403 unless caller is an admin, the user themself, or in a family with that user."""
    if _is_admin(caller):
        return
    try:
        uid = int(user_id)
    except (TypeError, ValueError):
        raise HTTPException(status_code=404, detail="Not found")
    if caller.id == uid:
        return
    if _family_ids(db, caller.id) & _family_ids(db, uid):
        return
    raise HTTPException(status_code=403, detail="Not allowed")


def assert_family_access(caller, family_id, db: Session) -> None:
    """403 unless caller is an admin or belongs to / owns the family."""
    if _is_admin(caller):
        return
    try:
        fid = int(family_id)
    except (TypeError, ValueError):
        raise HTTPException(status_code=404, detail="Not found")
    if fid in _family_ids(db, caller.id):
        return
    raise HTTPException(status_code=403, detail="Not allowed")
