<?php

// WordPress loads this drop-in after defining its database classes.
if (!defined('DB_ENGINE')) define('DB_ENGINE', 'sqlite');
require '/bagged-runtime/sqlite/wp-includes/sqlite/db.php';
