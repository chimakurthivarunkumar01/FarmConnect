"""
Validation utilities.
"""
import re


def validate_phone_number(phone_number: str) -> bool:
    """Validate Indian phone number format."""
    # Indian phone numbers: 10 digits, starting with 6-9
    pattern = r"^(\+91[-.\s]?)?[6-9]\d{9}$"
    return re.match(pattern, phone_number.replace(" ", "").replace("-", "")) is not None


def validate_gst_number(gst_number: str) -> bool:
    """Validate GST number format."""
    # GST: 15 character alphanumeric
    pattern = r"^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$"
    return re.match(pattern, gst_number) is not None


def validate_aadhar_number(aadhar_number: str) -> bool:
    """Validate Aadhar number format."""
    # Aadhar: 12 digits
    pattern = r"^\d{12}$"
    return re.match(pattern, aadhar_number) is not None


def validate_pan_number(pan_number: str) -> bool:
    """Validate PAN number format."""
    # PAN: 10 character alphanumeric
    pattern = r"^[A-Z]{5}[0-9]{4}[A-Z]$"
    return re.match(pattern, pan_number) is not None


def validate_postal_code(postal_code: str) -> bool:
    """Validate Indian postal code (PIN code)."""
    # Indian PIN code: 6 digits
    pattern = r"^\d{6}$"
    return re.match(pattern, postal_code) is not None
