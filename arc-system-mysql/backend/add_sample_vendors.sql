-- Delete existing vendor users
DELETE FROM users WHERE role = 'vendor';

-- Insert new sample vendor login credentials into users table
INSERT INTO arc_vendor_db.users (username, password, name, role) VALUES
-- Admin account
('arc_admin', 'RARC@2025', 'ARC Administrator', 'admin'),
-- Vendors
('VND001', 'Cg#72xLpQv!', 'Credgenics', 'vendor'),
('VND002', 'Rt9@LmX4zW$', 'IBrisk Consultancy Services', 'vendor'),
('VND003', 'Zp!85rTnKd%', 'Clear du Fintech Pvt Ltd', 'vendor'),
('VND004', 'Qm$27VkGh#9', 'Aakriti DEBT Solution', 'vendor'),
('VND005', 'Bn!46yLpZt@', 'Delta Finance', 'vendor'),
('VND006', 'Xo#91MsQr!8', 'ARO ASSOCIATES', 'vendor'),
('VND007', 'Yp!63zKwTd$', 'Astute Management Solution', 'vendor'),
('VND008', 'Fg#72nRkLp%', 'MOBICULE', 'vendor'),
('VND009', 'Hv@83xQmNt!', 'CODESIS', 'vendor'),
('VND010', 'Jk!57zTrLw$', 'Intelex', 'vendor'),
('VND011', 'Lp#96yQnFv%', 'NSK', 'vendor'),
('VND012', 'Mn@28zKrGh!', 'Red sun Financial Consultant', 'vendor'),
('VND013', 'Pr!64tLmZw$', 'Shine Global', 'vendor'),
('VND014', 'Qs#79vXkNt%', 'SP Associates', 'vendor'),
('VND015', 'Tw!85pQrLj@', 'Shine Global', 'vendor'),
('VND016', 'Uv#31mXkRt!', 'Attpro Business Solutions Private Limited', 'vendor'),
('VND017', 'Wx!94nTqLp$', 'SM Associate', 'vendor'),
('VND018', 'Yz#47rXkQp%', 'FNE Secured', 'vendor'),
('VND019', 'Za!82mLqRt$', 'Royal Solutions', 'vendor');
