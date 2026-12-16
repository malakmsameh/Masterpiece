<?php

/* English source strings are the keys of the Arabic interface catalog. */
$sourceStrings = array_keys(require __DIR__.'/../ar/ui.php');

return array_combine($sourceStrings, $sourceStrings);
