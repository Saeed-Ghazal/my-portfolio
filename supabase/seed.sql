-- The owner's real content, copied from src/lib/content.ts on 2027-01-01.
-- Run it once, after the migrations, on an empty database. Running it again
-- changes nothing: the second profile row is refused and everything rolls back.
--
-- Certificate dates are left empty. The certificates give a month or an unclear
-- day, a full date would be a guess, and the page shows no dates. As written:
--   IBM: December 2026. Udemy: March 2025. Microsoft Student Club: 11-4-2025,
--   day and month order not clear. IEEE SIGHT: none. UnoFirm: December 2026.

begin;

insert into public.profile
  (full_name, professional_title, short_intro, short_intro_accents, statement, statement_accents, bio, contact_email, avatar_path)
values
  (
    'Saeed Abdelwahab',
    'AI Engineer',
    'AI engineer building machines that see, decide and move.',
    array['see', 'decide', 'move'],
    'I develop intelligent systems and 3D designs, combining creativity and technology to turn ideas into working projects.',
    array['intelligent systems', '3D designs', 'working projects'],
    'My projects run from computer vision to competition robots. They bring together the parts I enjoy most: the model, the control code, the electronics and the 3D design that holds it all.',
    'saeed.montaser.ai@gmail.com',
    '/images/saeed-portrait.webp'
  );

insert into public.projects
  (title, description, github_url, image_path, image_alt, image_position, glow, video_path, video_label, technologies, is_published, sort_order)
values
  (
    'Face-Tracking Robot',
    'A webcam on a pan-tilt mount that finds a face, then turns to keep it centered in the frame.',
    'https://github.com/Saeed-Ghazal/Face-Tracking-Robot',
    '/images/projects/face-tracking-robot.webp',
    'Webcam on a black pan-tilt stand beside its solar-powered battery box',
    '30% 6%',
    '#5aa2ff',
    '/videos/face-tracking-robot.mp4',
    'The face-tracking robot powered on at a desk, moving its camera head',
    array['Python', 'OpenCV', 'Arduino UNO'],
    true,
    0
  ),
  (
    'Smart Basin',
    'A connected planter that reads its environment, waters itself and answers to a phone app. Designed for IEEE Pitchinno 2025.',
    'https://github.com/Saeed-Ghazal/Smart-Basin',
    '/images/projects/smart-basin.webp',
    'White window planter full of flowers with a small solar panel underneath',
    null,
    '#ffc93c',
    null,
    null,
    array['ESP32', 'IoT', 'Mobile app'],
    true,
    1
  ),
  (
    'Farm Robot',
    'An agricultural scout that plants, waters and reports on field conditions, with live video and Bluetooth control.',
    'https://github.com/Saeed-Ghazal/Farm-Robot',
    '/images/projects/farm-robot.webp',
    'Render of a white four-wheeled robot driving through a field',
    null,
    '#8fd14f',
    null,
    null,
    array['Arduino UNO', 'C++', 'Bluetooth'],
    true,
    2
  ),
  (
    'Fire-Fighting Robot',
    'A mobile robot with a 6-DOF arm that puts out small fires and collects balls by suction. Designed for the Fire Fighting Robot Contest.',
    'https://github.com/Saeed-Ghazal/Fier-Fihting-Robot',
    '/images/projects/fire-fighting-robot.webp',
    'Wheeled robot with a tall flexible hose arm in front of flames',
    '50% 58%',
    '#ff8a2a',
    null,
    null,
    array['ESP32', 'C++', '6-DOF arm'],
    true,
    3
  ),
  (
    'Line-Following Robot',
    'An autonomous robot that reads a track with a reflectance sensor array and holds the line through curves and turns.',
    'https://github.com/Saeed-Ghazal/Line-Following-Robot',
    '/images/projects/line-following-robot.webp',
    '3D model of a slim two-wheeled robot with red wheels',
    null,
    '#ff4b55',
    null,
    null,
    array['ESP32', 'C++', 'Sensor array'],
    true,
    4
  ),
  (
    'Sumo Robot',
    'An autonomous robot that locates its opponent and pushes it out of the ring. Designed for the National Sumo Robot Competition, HTUJO 2024.',
    'https://github.com/Saeed-Ghazal/Sumo-Robot',
    '/images/projects/sumo-robot.webp',
    'Black wedge-shaped sumo robot with orange wheels on a table',
    '50% 72%',
    '#ff6a3d',
    null,
    null,
    array['Lidar', 'IR sensors', 'Motor control'],
    true,
    5
  );

insert into public.certificates
  (title, issuer, description, credential_url, file_path, file_width, file_height, is_published, sort_order)
values
  (
    'Python for Data Science & AI: Hands-On Development',
    'IBM, through Coursera',
    null,
    'https://coursera.org/verify/C7N9U4E5EKIR',
    '/images/certificates/ibm-python-data-science.webp',
    1600,
    1227,
    true,
    0
  ),
  (
    'Python for Computer Vision with OpenCV and Deep Learning',
    'Udemy',
    null,
    'https://ude.my/UC-a92a34df-b0a5-40cd-8b67-6752d51efd8a',
    '/images/certificates/computer-vision.webp',
    1600,
    1190,
    true,
    1
  ),
  (
    'Data Science & Machine Learning',
    'Microsoft Student Club EELU',
    null,
    null,
    '/images/certificates/data-science-ml.webp',
    1600,
    1159,
    true,
    2
  ),
  (
    'n8n Automation',
    'IEEE SIGHT, Hashemite University',
    null,
    null,
    '/images/certificates/n8n-automation.webp',
    1600,
    1131,
    true,
    3
  ),
  (
    'Careers and Business in the Age of AI',
    'UnoFirm',
    'Workshop attendance',
    null,
    '/images/certificates/careers-age-of-ai.webp',
    1600,
    1131,
    true,
    4
  );

insert into public.skills
  (name, group_label, is_core, logo_path, icon, is_published, sort_order)
values
  ('Python', 'Code and libraries', true, '/images/skills/python.svg', null, true, 0),
  ('C++', 'Code and libraries', true, '/images/skills/cplusplus.svg', null, true, 1),
  ('C', 'Code and libraries', false, '/images/skills/c.svg', null, true, 2),
  ('Java', 'Code and libraries', false, '/images/skills/java.svg', null, true, 3),
  ('MATLAB', 'Code and libraries', false, '/images/skills/matlab.svg', null, true, 4),
  ('PyTorch', 'Code and libraries', false, '/images/skills/pytorch.svg', null, true, 5),
  ('TensorFlow', 'Code and libraries', false, '/images/skills/tensorflow.svg', null, true, 6),
  ('OpenCV', 'Code and libraries', true, '/images/skills/opencv.svg', null, true, 7),
  ('NumPy', 'Code and libraries', false, '/images/skills/numpy.svg', null, true, 8),
  ('Fusion 360', '3D design', false, '/images/skills/fusion.svg', null, true, 9),
  ('Blender', '3D design', false, '/images/skills/blender.svg', null, true, 10),
  ('SolidWorks', '3D design', false, '/images/skills/solidworks.svg', null, true, 11),
  ('Machine learning', 'Artificial intelligence', false, null, 'brain', true, 12),
  ('Deep learning', 'Artificial intelligence', false, null, 'network', true, 13),
  ('Computer vision', 'Artificial intelligence', true, null, 'vision', true, 14),
  ('Natural language processing', 'Artificial intelligence', false, null, 'language', true, 15),
  ('Data analysis', 'Artificial intelligence', false, null, 'chart', true, 16),
  ('Arduino', 'Robotics', true, '/images/skills/arduino.svg', null, true, 17),
  ('Raspberry Pi', 'Robotics', false, '/images/skills/raspberrypi.svg', null, true, 18),
  ('Linux', 'Robotics', false, '/images/skills/linux.webp', null, true, 19),
  ('Robot development', 'Robotics', true, null, 'robot', true, 20),
  ('Simulation', 'Robotics', false, null, 'simulation', true, 21);

insert into public.social_links
  (platform, label, url, sort_order)
values
  ('github', 'GitHub', 'https://github.com/Saeed-Ghazal', 0),
  ('linkedin', 'LinkedIn', 'https://www.linkedin.com/in/saeed-ghazal-a81941302/', 1),
  ('youtube', 'YouTube', 'https://www.youtube.com/@SaeedGhazal-x2f7n', 2),
  ('instagram', 'Instagram', 'https://www.instagram.com/saeed_ghazalll/', 3);

commit;
