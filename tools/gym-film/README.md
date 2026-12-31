# The gym film

These scripts build and render the clips and pictures of the home page. The website does not need them: it only plays the
finished files in `public/media/gym`. Use them to change the lifter, the room or the movement.

You need Blender 4.5 with the MPFB add-on, and a work folder outside the project. Set `W` to that folder and put in it:

- `dl/hdri/gym.hdr`: `gym_01` at 2k from polyhaven.com
- `data/sys`, `data/skins`, `data/pants`: the unpacked "MakeHuman system assets", "Skins 02" and "Pants 03" packs from
  makehumancommunity.org
- empty folders `work`, `frames`, `stills` and `out`

Run each with `blender -b -P <script> -- <arguments>`:

1. `human.py` builds the lifter: body, face, shorts and shoes, skeleton. `FACE` and `PAIRS` shape his face.
2. `scene.py` adds the room (`gym.py`), the materials (`look.py`), the movement (`anim.py`), a shape that keeps the back
   natural with raised arms (`fixlat.py`), and his shirt, hair and beard (`outfit.py`). It saves `work/scene.blend`.
   The colours of the shirt are in `COLOUR` in `outfit.py`, and the name on it is `logo.png`.
   `portrait.py -- test.png 640 20 face three side backq` takes quick test pictures of him in the folder `port`.
3. `render.py -- 0 393` renders the frames. It takes about 16 seconds a frame on a laptop and picks up where it stopped.
   If only the people changed, set `REUSE` to a folder with the earlier frames. Then only the part around them is rendered
   and blended into the earlier frame (`repaint.py`). This works for `travel.py` too.
4. `encode.py` makes the videos from these frames. `up` is `down` played backwards.

   | Clip | Frames | Starts with | Ends with |
   | --- | --- | --- | --- |
   | `walk` | 0 to 125 (phones: from 12) | | weights in hand |
   | `curl` | 126 to 233 | weights in hand | weights in hand |
   | `down` | 234 to 291 | weights in hand | hands free |
   | `flex` | 292 to 393 | hands free | hands free |
   | `up` | 291 to 235 | hands free | weights in hand |

   | File | Arguments after the frames |
   | --- | --- |
   | `-wide` | `0 1600 1600 900 21` |
   | `-wide-s` | `0 1600 960 540 25` |
   | `-phone` | `820 780 720 832 23` |
   | `-phone-s` | `820 780 480 554 25` |

   If you change the length of a curl, change `REP` in `src/components/home/filmPlayer.js` too.
5. `stills.py -- 1 40 <names>` takes the pictures for the sections under the film: `scanner lockers coach grip rack disc
   room-night room-dawn room-day room-dusk`.
6. `picture.py` turns a frame or still into a web picture. The arguments are listed in the file.
7. `travel.py -- travel 1280 14 36 hero:out scanner:in scanner:out lockers:in lockers:out rack:in rack:out coach:in
   coach:out room-dawn:in` renders the camera moves between the areas, 36 frames each, about 8 seconds a frame. An area is
   left past a dark pillar and the next one is entered from behind the same pillar, so the light can change unseen. The
   first frame of an `out` and the last frame of an `in` have to match the still picture of that area.
8. `pack.py travel ../../public/media/gym` packs them into the files that scrolling plays. This one runs with normal Python,
   numpy and Pillow, not in Blender. It also measures how far the view shifts between pictures, so the page can draw
   positions in between. `FRAMES` in `src/components/home/tour.js` has to match.
9. `duo.py -- duo 1 64 front:176:-35:122:.0
   back:160:140:122:.0:.62:.012,.016,.035:.55,.58,.62` renders the two training partners of the
   last section on a clear background. The numbers are the frame of the film, the angle, the lens, the height of the
   camera, and for the second one his skin tone, the colour of his shorts and that of his shirt.
