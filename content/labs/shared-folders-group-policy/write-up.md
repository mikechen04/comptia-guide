# Active Directory lab: shared folders and Group Policy

## Summary
I shared a folder with one team, and used Group Policy to connect it as a drive for them.

## Access plan
| Group | Share permission | File (NTFS) permission | Result |
|---|---|---|---|
| Sales | Change | Modify | |
| Everyone else | | | |

## Group Policy
| Setting | Who gets it | Why |
|---|---|---|
| S: drive | | |
| No Control Panel | | |

## Test results
| Signed in as | S: drive? | Can open the folder? |
|---|---|---|
| Ana (Sales) | | |
| Priya (Accounting) | | |

## If a policy didn't apply, I would check
1.
2.
3.

## Proof that it works
[Screenshots of the drive and of gpresult]
